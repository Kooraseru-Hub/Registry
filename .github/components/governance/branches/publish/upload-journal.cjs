"use strict";
const fs=require("node:fs"),path=require("node:path"),{createHash}=require("node:crypto");
const validReference=value=>typeof value==="string"&&/^upload:\/\/[A-Za-z0-9]+\.png$/.test(value);
function identity(topic,name,bytes){
 if(!Number.isSafeInteger(topic)||topic<1||!/^[-a-z]+$/.test(name)||!Buffer.isBuffer(bytes)||!bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])))throw Error("Invalid topic artwork identity");
 const digest=createHash("sha256").update(bytes).digest("hex");
 return {name:"devforum/uploads/"+topic+"-"+name+"-"+digest+".json",record:{schemaVersion:1,topic,asset:name,digest}};
}
async function journal(mode,io,record,reference){
 const existing=await io.read();
 if(existing){
  const {status,reference:previous,...identity}=existing.record;
  if(JSON.stringify(identity)!==JSON.stringify(record))throw Error("Artwork receipt identity mismatch");
  if(status==="uploaded"&&validReference(previous)){
   if(mode==="complete"&&reference!==previous)throw Error("Artwork receipt already records a different reference");
   return {status:"uploaded",reference:previous};
  }
  if(status!=="pending")throw Error("Invalid artwork receipt state");
 }
 if(mode==="reserve"){
  if(existing)throw Error("[ACTION_REQUIRED] Previous upload outcome is unresolved; inspect the artwork receipt and public topic before retrying");
  await io.write({...record,status:"pending"},null);
  return {status:"reserved"};
 }
 if(mode!=="complete"||!existing||!validReference(reference))throw Error("Missing upload reservation or reference");
 await io.write({...record,status:"uploaded",reference},existing.sha);
 return {status:"uploaded",reference};
}
// A stale run cannot reserve another upload, but must record an already
// performed external side effect. The existing exact pending reservation
// and receipt validation still apply to completion.
function authorizeReceipt(mode,e,assertAccepted,fixtureExists){
 if(!["reserve","complete"].includes(mode))throw Error("Unknown artwork receipt operation");
 if(fixtureExists)throw Error("Rehearsal fixture cannot authorize publication");
 if(mode==="reserve")assertAccepted(e);
}
async function main(){
 const e=process.env;
 if(e.GITHUB_ACTIONS!=="true"||e.ACT==="true"||!["push","workflow_dispatch"].includes(e.GITHUB_EVENT_NAME)||!e.CI_DEFAULT_BRANCH||e.GITHUB_REF!=="refs/heads/"+e.CI_DEFAULT_BRANCH)throw Error("Trusted default branch required");
 const [mode,file,name,reference]=process.argv.slice(2);
 const config=JSON.parse(fs.readFileSync("build/resolved/devforum/main.json","utf8"));
 const {name:receipt,record}=identity(config.destination.topicId,name,fs.readFileSync(file));
 const {accepted}=require("../../state/drive.cjs");
 authorizeReceipt(mode,e,accepted,fs.existsSync("build/state.fixture"));
 const {withJournal}=require(path.resolve("dependencies/managed/packages/ci-packages/storage/journal.cjs"));
 const started=Date.now();
 const result=await withJournal(e.GITHUB_REPOSITORY,async state=>{
  const io=state.file(receipt);return journal(mode,io,record,reference);
 });
 if(e.CI_STORAGE_TIMINGS==="true")console.error("Artwork receipt "+mode+" "+name+": "+(Date.now()-started)+"ms");
 console.log(JSON.stringify(result));
}
module.exports={identity,journal,authorizeReceipt};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
