"use strict";
const fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../../../..");
const packageRoot=path.join(root,"dependencies/managed/packages/ci-packages/roblox");
const workflow=".github/workflows/roblox.yml";
const source="roblox/api-contract";
function diagnostic(file,line,severity,message,infrastructure=false){
 console.log("::rule-finding::"+JSON.stringify({file,line,column:1,severity,source,message,checkerFailure:infrastructure}));
}
async function json(url){
 const res=await fetch(url,{redirect:"error",credentials:"omit",signal:AbortSignal.timeout(30000)});
 if(!res.ok)throw Error("OpenAPI download failed (HTTP "+res.status+")");
 return res.json();
}
async function main(){
 const contents=fs.readFileSync(path.join(root,workflow),"utf8");
 const line=contents.split("\n").findIndex(s=>s.includes("repository: Kooraseru-Hub/CI-Packages"))+2;
 let contract,verifySpec,reconcile,plan;
 try{
  ({contract,verifySpec}=require(path.join(packageRoot,"api-contract.cjs")));
  ({reconcile,plan}=require(path.join(packageRoot,"experience.cjs")));
 }catch{diagnostic(workflow,line,"error","Pinned provider contract implementation unavailable",true);return;}
 let spec;
 try{
  if(!/^https:\/\/raw\.githubusercontent\.com\/Roblox\/creator-docs\/[a-f0-9]{40}\/content\/en-us\/reference\/cloud\/cloud\.docs\.json$/.test(contract.source))throw Error("Unapproved schema source");
  spec=await json(contract.source);verifySpec(spec);
 }catch(error){diagnostic(workflow,line,"error",error.message,true);return;}
 // Exercise actual request construction against the upstream operation schema.
 // No Roblox credentials or mutation requests are used during code review.
 const {filesystem,experience,base}=require("../../governance/state/roblox-config.cjs");
 const io=filesystem(root),dir=base+"/experiences";
 if(!io.exists(dir))return;
 for(const name of io.list(dir)){
  const file=dir+"/"+name+"/settings.json";
  let config;
  try{config={...experience(io,name),universeId:"12",placeId:"34"};}
  catch(error){diagnostic(file,1,"error",error.message);continue;}
  try{
   const expected=plan(config);
   const universe={path:"universes/12",rootPlace:"universes/12/places/34",visibility:"PRIVATE"};
   const place={path:universe.rootPlace,root:true,displayName:expected.displayName+"-fixture",description:expected.description+"-fixture"};
   let patches=0;
   const request=async(url,opts)=>{
    const u=new URL(url);
    if(u.origin!=="https://apis.roblox.com")throw Error("Unexpected provider origin");
    const endpoint=u.pathname.replace(/\/universes\/12(?=\/|$)/,"/universes/{universe_id}").replace(/\/places\/34$/,"/places/{place_id}");
    const operation=spec.paths?.[endpoint]?.[opts.method.toLowerCase()];
    if(!operation)throw Error("Undocumented API operation: "+opts.method+" "+u.pathname);
    if(opts.method==="PATCH"){
      const ref=operation.requestBody?.content?.["application/json"]?.schema?.$ref;
      const schema=spec.components.schemas[ref?.split("/").pop()];
      const body=JSON.parse(opts.body);
      const mask=u.searchParams.get("updateMask")?.split(",")||[];
      if(!schema||mask.length!==Object.keys(body).length||mask.some(k=>!Object.hasOwn(body,k)))throw Error("Request body and field mask disagree");
      for(const [k,val] of Object.entries(body)){
       const field=schema.properties?.[k];
       if(!field||field.readOnly||field.type!==typeof val)throw Error("Field is unknown, read-only or has the wrong type: "+k);
      }
      Object.assign(place,body);patches++;
    }else if(opts.method!=="GET")throw Error("Unexpected write in metadata rehearsal");
    return Response.json(endpoint===contract.placeRoute?place:universe);
   };
   await reconcile(config,{key:"offline-contract-fixture",confirm:true,phase:"metadata",request,wait:async()=>{}});
   if(patches!==1||place.displayName!==expected.displayName||place.description!==expected.description)throw Error("Metadata rehearsal did not update the root place");
   await reconcile(config,{key:"offline-contract-fixture",confirm:true,phase:"metadata",request,wait:async()=>{}});
   if(patches!==1)throw Error("Matching metadata must not perform a second PATCH");
  }catch(error){diagnostic(workflow,line,"error",error.message,true);}
 }
 // A pinned spec is the reproducible baseline; upstream drift is visible but
 // does not prevent unrelated changes when the provider is unavailable.
 try{
  const latest=await json(contract.source.replace(/\/Roblox\/creator-docs\/[a-f0-9]{40}\//,"/Roblox/creator-docs/main/"));
  verifySpec(latest);
 }catch(error){diagnostic(workflow,line,"warning","Current upstream API contract requires review: "+error.message);}
 console.log("Roblox metadata API contract review completed");
}
if(require.main===module)main().catch(error=>diagnostic(workflow,1,"error",error.message,true));
