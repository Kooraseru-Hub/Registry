"use strict";
const fs=require("node:fs"),path=require("node:path");
const {reconcile}=require(path.resolve("build/ci-packages/packages/roblox/experience.cjs"));
const config=JSON.parse(fs.readFileSync(process.argv[2],"utf8")),phase=process.argv[3];
const key=process.env.ROBLOX_ASSET_API_KEY;
function safe(value){return String(value??"").replaceAll(key||"\0","[redacted]").replace(/https?:\/\/\S+/g,"[url]").replace(/[\x00-\x1f\x7f]/g," ").slice(0,360);}
function annotate(message){console.log("::warning title=Roblox experience action required::"+safe(message).replaceAll("%","%25"));}
let rejected;
async function request(url,options){
 const response=await fetch(url,options);
 if(!response.ok){
  let details=[];
  try{const body=await response.clone().json();details=(Array.isArray(body.errors)?body.errors:[body]).slice(0,3).map(item=>safe([item.code||item.status,item.message].filter(Boolean).join(": "))).filter(Boolean);}
  catch{}
  const mask=new URL(url).searchParams.get("updateMask");
  rejected={method:options.method,status:response.status,fields:mask||"",details};
  console.log("Roblox response: "+JSON.stringify(rejected));
 }
 return response;
}
(async()=>{
 const e=process.env;
 if(e.GITHUB_ACTIONS!=="true"||e.ACT==="true"||!["push","workflow_dispatch"].includes(e.GITHUB_EVENT_NAME)||e.GITHUB_REF!=="refs/heads/"+e.CI_DEFAULT_BRANCH)throw Error("Trusted default branch required");
 console.log(JSON.stringify(await reconcile(config,{key,confirm:true,phase,request})));
})().catch(error=>{
 const overview="https://create.roblox.com/dashboard/creations/experiences/"+config.universeId+"/overview";
 if(phase==="metadata"&&rejected?.status===400)annotate("Roblox rejected "+(rejected.fields||"metadata")+". Inspect the provider response above. Check name and description in "+overview+" and config/publishing/roblox/experiences/testing. Do not rotate the key or retry blindly.");
 if(phase==="visibility"&&[400,403].includes(rejected?.status))annotate("Verify experience eligibility, genre and Audience > Content Ratings in "+overview+". Complete the questionnaire accurately before retrying Publish > experience.");
 const classification=String(error.message).match(/^\[([A-Z_]+)\]/)?.[1]||"UNKNOWN";
 fs.mkdirSync("build/reporting/experience",{recursive:true});
 fs.writeFileSync("build/reporting/experience/result.json",JSON.stringify({phase,classification,...(rejected||{}),message:safe(error.message)})+"\n");
 console.error(safe(error.message));process.exitCode=1;
});
