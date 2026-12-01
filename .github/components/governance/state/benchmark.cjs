"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync,spawnSync}=require("node:child_process");
const identity=value=>typeof value==="string"&&/^[1-9]\d{0,19}$/.test(value);
const sha=value=>typeof value==="string"&&/^[a-f0-9]{40}$/.test(value);
const read=file=>JSON.parse(fs.readFileSync(file,"utf8"));
function changed(before,after,paths,{cwd=process.cwd()}={}){
 if(!sha(before)||!sha(after))throw Error("Invalid benchmark revision");
 if(!Array.isArray(paths)||!paths.length||paths.some(p=>typeof p!=="string"||!p.split("/").filter(Boolean).every(x=>/^[\w.-]+$/.test(x)&&x!=="."&&x!=="..")||p.startsWith("/")))throw Error("Invalid benchmark paths");
 const exists=spawnSync("git",["cat-file","-e",before+"^{commit}"],{cwd,stdio:"ignore"});
 if(exists.status!==0)throw Error("Last measured revision is unavailable; restore its commit before retrying");
 const diff=spawnSync("git",["diff","--quiet",before,after,"--",...paths],{cwd,stdio:"ignore"});
 if(diff.error||![0,1].includes(diff.status))throw Error("Could not compare benchmark inputs");
 return diff.status===1;
}
function destinationIdentity(destination){
 if(!destination||destination.universeId===""&&destination.placeId==="")return null;
 if(![destination.universeId,destination.placeId].every(identity))throw Error("Set both destination IDs as decimal strings in config/benchmarks.json");
 return {schemaVersion:1,universeId:destination.universeId,placeId:destination.placeId};
}
function decide({testing,demo,last,commit,paths,compare=changed}){
 if(!testing)return {status:"setup-required"};
 if(testing.schemaVersion!==1||![testing.universeId,testing.placeId].every(identity))throw Error("Invalid benchmark state");
 if(testing.universeId===demo.universeId||testing.placeId===demo.placeId)throw Error("Benchmark must not target the demonstration experience");
 if(!last||last.benchmarkUniverseId!==testing.universeId||last.benchmarkPlaceId!==testing.placeId)return {status:"measure",...testing};
 return {status:compare(last.commit,commit,paths)?"measure":"unchanged",...testing};
}
async function verifyPrivate(testing,demo,{key,request=fetch}={}){
 if(!key||/[\r\n]/.test(key))throw Error("[CREDENTIAL_MISSING] Roblox key is absent");
 if(![testing.universeId,testing.placeId].every(identity)||testing.universeId===demo.universeId||testing.placeId===demo.placeId)throw Error("[CONFIGURATION_ERROR] Benchmark must use a separate experience");
 const base="universes/"+testing.universeId,root=base+"/places/"+testing.placeId;
 async function get(p){
  const res=await request("https://apis.roblox.com/cloud/v2/"+p,{headers:{"x-api-key":key,Accept:"application/json"},redirect:"error",credentials:"omit",signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error("["+(res.status===401?"AUTHENTICATION_FAILED":res.status===403?"ACCESS_DENIED":"REQUEST_REJECTED")+"] Test-place read HTTP "+res.status);
  return res.json();
 }
 const universe=await get(base),place=await get(root);
 if(universe.path!==base||universe.rootPlace!==root||place.path!==root||place.root!==true)throw Error("[CONFIGURATION_ERROR] Expected the root place of the supplied universe");
 if(universe.visibility!=="PRIVATE")throw Error("[ACTION_REQUIRED] Benchmark experience must be private; keep the demonstration separate");
 return testing;
}
async function main(){
 const e=process.env;
 if(e.GITHUB_ACTIONS!=="true"||e.ACT==="true"||e.GITHUB_EVENT_NAME!=="push"||e.GITHUB_REF!=="refs/heads/"+e.CI_DEFAULT_BRANCH)throw Error("Trusted default branch required");
 const demo=read("build/state/roblox/testing.json");
 let testing=fs.existsSync("build/state/roblox/benchmark.json")?read("build/state/roblox/benchmark.json"):null;
 const {paths,destination,methodology}=read("config/benchmarks.json");
 const candidate=destinationIdentity(destination);
 if(candidate){
  if(testing&&(testing.universeId!==candidate.universeId||testing.placeId!==candidate.placeId))throw Error("Existing benchmark identity cannot be silently replaced");
  if(!testing){
   const ref=execFileSync("git",["ls-remote","origin",e.GITHUB_REF],{encoding:"utf8"}).trim().split(/\s/)[0];
   if(ref!==e.GITHUB_SHA)throw Error("Stale source revision");
   await verifyPrivate(candidate,demo,{key:e.ROBLOX_TEST_API_KEY});
   const {withJournal}=require(path.resolve("build/ci-packages/packages/storage/journal.cjs"));
   await withJournal(e.GITHUB_REPOSITORY,async journal=>{
    const state=journal.file("roblox/benchmark.json");await state.verify();
    if(await state.read())throw Error("Test-place state changed concurrently; rerun without adoption inputs");
    await state.write(candidate,null);
   });
   testing=candidate;
  }
 }
 const last=read("build/state/benchmarks/latest.json");
 const cache=require("./benchmark-cache.cjs");
 let result=decide({testing,demo,last,commit:e.GITHUB_SHA,paths,compare:()=>true});
 if(testing){
  const current=cache.inputs(e.GITHUB_SHA,testing,methodology);
  if(cache.matchesPublished(last,current))result={status:"unchanged",...testing};
  else if(await cache.withStore(store=>cache.load(store,current,"build/artifacts/benchmarks/cloud/registry")))result={status:"cached",...testing};
 }
 console.log("Benchmark decision: "+result.status);
 if(result.status==="setup-required"){
  console.log("::warning title=ACTION_REQUIRED - benchmark setup::Publish a new PRIVATE Baseplate experience under the project organization in Roblox Studio, verify Open Cloud access, then add both IDs to config/benchmarks.json and merge to source. Benchmark runs automatically. See tests/registry/benchmarks/README.md for step-by-step setup. Never use the demo.");
 }else if(result.status==="measure"){
  await verifyPrivate(testing,demo,{key:e.ROBLOX_TEST_API_KEY});
 }else console.log("No new cloud measurement required.");
 fs.appendFileSync(e.GITHUB_OUTPUT,"status="+result.status+"\n"+(result.status==="measure"?"universeId="+testing.universeId+"\nplaceId="+testing.placeId+"\n":""));
}
module.exports={changed,decide,verifyPrivate,destinationIdentity};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
