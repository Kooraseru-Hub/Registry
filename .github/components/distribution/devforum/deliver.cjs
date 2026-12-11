// Reviewed release delivery uses the same authoritative journal as topic artwork.
"use strict";
const fs=require("node:fs"),path=require("node:path");
function adapter(journal,directory){
 if(directory!=="devforum/releases")throw Error("Invalid release receipt directory");
 const file=key=>{if(!/^[a-f0-9]{64}$/.test(key))throw Error("Invalid release identity");return journal.file(directory+"/"+key+".json");};
 async function read(key){
  const previous=await file(key).read();
  if(previous){const r=previous.record;if(r.key!==key||!["pending","published"].includes(r.state)||!Number.isSafeInteger(r.releaseId)||r.releaseId<1||!/^[a-f0-9]{40}$/.test(r.commit)||r.state==="published"&&(!Number.isSafeInteger(r.postId)||r.postId<1))throw Error("Invalid stored release receipt");}
  return previous;
 }
 return {async verifyBranch(){const head=await journal.latest();if(!head||head.value.pending)throw Error("State not ready");},
  async load(key){return (await read(key))?.record||null;},
  async reserve(key,value){if(await read(key))return false;await file(key).write({key,...value},null);return true;},
  async complete(key,value){const previous=await read(key);if(previous&&(previous.record.releaseId!==value.releaseId||previous.record.postId&&previous.record.postId!==value.postId))throw Error("Release receipt identity changed");await file(key).write({key,...value},previous?.sha??null);}
 };
}
async function main(){
 const [repository,tag,configPath,approval]=process.argv.slice(2);
 const config=JSON.parse(fs.readFileSync(configPath,"utf8"));
 if(config.delivery.backend!=="storage")throw Error("Expected storage receipt backend");
 require("../../governance/state/drive.cjs").accepted();
 const packages=path.resolve("dependencies/managed/packages/ci-packages");
 const {withJournal}=require(path.join(packages,"storage/journal.cjs"));
 const {send}=require(path.join(packages,"devforum/delivery.cjs"));
 await withJournal(repository,async journal=>console.log(JSON.stringify(await send(repository,tag,config,approval,{receipts:adapter(journal,config.delivery.receiptDirectory)}))));
}
module.exports={adapter};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
