"use strict";
const fs=require("node:fs/promises"),path=require("node:path"),os=require("node:os"),{execFileSync}=require("node:child_process"),{createHash}=require("node:crypto");
const NAMES=["measurement.json","matrix.log","matrix-samples.csv","require-cold-matrix.svg","require-warm-matrix.svg","registry-cold-matrix.svg","registry-warm-matrix.svg"];
const MAX=32*1024*1024;
function inputs(commit,testing,methodology,{cwd=process.cwd(),paths=["source"]}={}){
 if(!/^[a-f0-9]{40}$/.test(commit)||!Number.isSafeInteger(methodology)||methodology<1||![testing.universeId,testing.placeId].every(x=>/^[1-9]\d*$/.test(x)))throw Error("Invalid benchmark cache inputs");
 const specs=Array.isArray(paths)&&paths.map(p=>typeof p==="string"?p.replace(/\/$/,""):"");
 if(!specs||!specs.includes("source")||new Set(specs).size!==specs.length||specs.some(p=>!p.split("/").every(x=>/^[\w.-]+$/.test(x)&&x!=="."&&x!=="..")))throw Error("Invalid benchmark paths");
 const trees=[...specs].sort().map(p=>{
  const oid=execFileSync("git",["rev-parse","--verify",commit+":"+p],{cwd,encoding:"utf8"}).trim();
  if(!/^[a-f0-9]{40}$/.test(oid))throw Error("Invalid benchmark object");
  return [p,oid];
 });
 const tree=trees.length===1?trees[0][1]:createHash("sha256").update(JSON.stringify(trees)).digest("hex");
 const identity={tree,methodology,universeId:testing.universeId,placeId:testing.placeId};
 return {...identity,paths:specs.sort(),key:createHash("sha256").update(JSON.stringify(identity)).digest("hex")};
}
function matchesPublished(last,current,{identify=inputs}={}){
 if(!last||last.benchmarkUniverseId!==current.universeId||last.benchmarkPlaceId!==current.placeId)return false;
 if(last.fingerprint!==undefined)return last.fingerprint===current.key;
 return current.methodology===1&&identify(last.commit,current,1).key===current.key;
}
function validateMeasurement(m,current,{identify=inputs}={}){
 if(!m||m.runtime!=="Roblox Open Cloud"||!/^[1-9]\d*$/.test(m.version)||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(m.started)||Number.isNaN(Date.parse(m.started))||m.benchmarkUniverseId!==current.universeId||m.benchmarkPlaceId!==current.placeId||identify(m.commit,current,current.methodology,{paths:current.paths}).key!==current.key)throw Error("Measurement does not match benchmark inputs");
}
function assertTrusted(e,branch){
 if(e.GITHUB_ACTIONS!=="true"||e.ACT==="true"||!(e.GITHUB_EVENT_NAME==="push"||e.GITHUB_EVENT_NAME==="workflow_dispatch"&&e.BENCHMARK_MANUAL_RELEASE==="true")||!branch||e.GITHUB_REF!=="refs/heads/"+branch)throw Error("Trusted source event required for benchmark");
}
async function withStore(fn){
 const e=process.env;
 assertTrusted(e,e.STORAGE_DEFAULT_BRANCH);
 const storage=require(path.resolve("dependencies/managed/packages/ci-packages/storage/storage.cjs"));
 return storage.withDrive(await storage.load(e.GITHUB_REPOSITORY),e.GITHUB_REPOSITORY,fn,e);
}
async function temporary(fn){const dir=await fs.mkdtemp(path.join(os.tmpdir(),"benchmark-cache-"));try{return await fn(path.join(dir,"measurement.json"));}finally{await fs.rm(dir,{recursive:true,force:true});}}
function prefix(current){if(!/^[a-f0-9]{64}$/.test(current.key))throw Error("Invalid cache key");return "benchmarks/cache/"+current.key;}
async function save(store,current,directory,{identify=inputs}={}){
 const encoded={};let total=0;
 for(const name of NAMES){const file=path.join(directory,name),stat=await fs.lstat(file);if(!stat.isFile()||stat.size<1||stat.size>MAX)throw Error("Invalid benchmark output "+name);const bytes=await fs.readFile(file);total+=bytes.length;if(total>MAX)throw Error("Benchmark bundle too large");encoded[name]=bytes.toString("base64");}
 validateMeasurement(JSON.parse(Buffer.from(encoded["measurement.json"],"base64")),current,{identify});
 const existing=await store.list(prefix(current));if(existing.length)throw Error("Benchmark cache already exists; use the verified existing result");
 return temporary(async file=>{const bytes=Buffer.from(JSON.stringify({identity:current,files:encoded})+"\n");if(bytes.length>MAX)throw Error("Benchmark bundle too large");await fs.writeFile(file,bytes);return store.put(prefix(current),file);});
}
async function load(store,current,directory,{identify=inputs}={}){
 const items=await store.list(prefix(current));
 if(!items.length)return false;
 if(items.length!==1)throw Error("Conflicting benchmark cache entries");
 const object=items[0],match=new RegExp("^"+prefix(current)+"/([a-f0-9]{64})/measurement\\.json$").exec(object.key);
 if(!match||object.bytes<1||object.bytes>MAX)throw Error("Invalid benchmark cache entry");
 return temporary(async file=>{
  await store.get(object.key,file,match[1]);const bytes=await fs.readFile(file);if(bytes.length>MAX)throw Error("Benchmark bundle too large");
  const bundle=JSON.parse(bytes);if(JSON.stringify(bundle.identity)!==JSON.stringify(current)||Object.keys(bundle.files).sort().join(",")!==[...NAMES].sort().join(","))throw Error("Invalid benchmark bundle");
  const decoded={};for(const name of NAMES){const raw=bundle.files[name];if(typeof raw!=="string")throw Error("Invalid benchmark bytes");const value=Buffer.from(raw,"base64");if(!value.length||value.toString("base64")!==raw)throw Error("Invalid benchmark bytes");decoded[name]=value;}
  validateMeasurement(JSON.parse(decoded["measurement.json"]),current,{identify});
  await fs.mkdir(directory,{recursive:true});for(const name of NAMES)await fs.writeFile(path.join(directory,name),decoded[name],{flag:"wx"});
  return true;
 });
}
async function main(){
 const [mode,directory]=process.argv.slice(2);
 if(mode!=="save"||!directory)throw Error("Expected save <directory>");
 const config=JSON.parse(await fs.readFile("config/benchmarks.json"));
 const current=inputs(process.env.GITHUB_SHA,config.destination,config.methodology,{paths:config.paths});
 const m=JSON.parse(await fs.readFile(path.join(directory,"measurement.json")));
 if(m.commit!==process.env.GITHUB_SHA)throw Error("Cannot cache a measurement for another source revision");
 const receipt=await withStore(store=>save(store,current,directory));
 console.log("Verified benchmark cache "+receipt.key);
}
module.exports={assertTrusted,inputs,matchesPublished,validateMeasurement,withStore,save,load,NAMES};
if(require.main===module)main().catch(e=>{console.error(e.message);process.exitCode=1;});
