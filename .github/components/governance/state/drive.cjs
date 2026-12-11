// Authoritative publication state lives in the organization's storage journal.
"use strict";
const fs=require("node:fs/promises"),fss=require("node:fs"),path=require("node:path"),os=require("node:os"),{execFileSync}=require("node:child_process"),assert=require("node:assert/strict");
const sha=s=>/^[a-f0-9]{40}$/.test(s||"");
const root=path.resolve(__dirname,"../../../..");
const packages=()=>path.resolve(process.env.CI_PACKAGES_DIR||"dependencies/managed/packages/ci-packages");
const journalPackage=()=>require(path.join(packages(),"storage/journal.cjs"));
function git(args,{env=process.env,cwd=root}={}){
 try{return execFileSync("git",args,{env:{...env,GIT_TERMINAL_PROMPT:"0"},cwd,encoding:"utf8",maxBuffer:64*1024*1024,timeout:120000,stdio:["ignore","pipe","pipe"]}).trim();}
 catch(e){throw Error("Git "+args[0]+" failed ("+(e.status??e.code??"unknown")+")");}
}
function remoteHead(branch,{optional=false,env=process.env}={}){
 const result=git(["ls-remote","origin","refs/heads/"+branch],{env});
 if(!result&&optional)return null;
 const match=/^([a-f0-9]{40})\s+refs\/heads\/([A-Za-z0-9_/-]+)$/.exec(result);
 if(!match||match[2]!==branch)throw Error("Invalid or missing "+branch+" ref");
 return match[1];
}
function accepted(e=process.env){
 if(!e.STORAGE_DEFAULT_BRANCH||remoteHead(e.STORAGE_DEFAULT_BRANCH)!==e.GITHUB_SHA)throw Error("Stale source revision; do not mutate publication state");
 if(fss.existsSync("build/state.fixture"))throw Error("Rehearsal fixture cannot authorize publication");
}
async function restoreHead(head,directory){
 const {restore}=journalPackage();
 if(!head||head.value.pending)throw Error("State not initialized or publication needs recovery");
 await fs.mkdir(path.dirname(path.resolve(directory)),{recursive:true});
 await restore(head.value.files,directory);
 await fs.writeFile(directory+".head",head.digest+"\n",{flag:"wx"});
}
async function initialize(j){
 const {collect,restore}=journalPackage();
 accepted();
 let head=await j.latest(),legacy=remoteHead("ci-state",{optional:true});
 if(!head){
  if(!legacy)throw Error("Missing authoritative state and legacy migration ref");
  git(["fetch","--quiet","--no-tags","origin","refs/heads/ci-state"]);
  if(git(["rev-parse","FETCH_HEAD"])!==legacy)throw Error("Legacy state changed during migration");
  const tmp=await fs.mkdtemp(path.join(os.tmpdir(),"state-migration-"));
  try{
   const original=path.join(tmp,"original"),restored=path.join(tmp,"restored");
   const {snapshot}=require(path.join(packages(),"state/state.cjs"));
   if(!snapshot({cwd:root,ref:legacy,output:original}))throw Error("Legacy state is empty");
   const initial=await collect(original);
   // Validate the original data before importing it; no silent adoption.
   const {resolve}=require("./resolve.cjs");
   resolve({directory:original,output:path.join(tmp,"resolved")});
   head=await j.initialize(initial,legacy);
   await restore(head.value.files,restored);
   assert.deepEqual(await collect(restored),initial,"Migrated state did not restore byte-for-byte");
   if(remoteHead("ci-state")!==legacy)throw Error("Legacy state changed after migration; reconcile before publication");
  }finally{await fs.rm(tmp,{recursive:true,force:true});}
 }else if(legacy&&head.value.migration!==legacy)throw Error("Legacy state changed since migration; reconcile before continuing");
 head=await j.recover(remoteHead("main"));
 console.log("Verified authoritative Drive state revision "+head.sequence+" ("+head.digest+")");
 return head;
}
async function state(mode,directory="build/state"){
 const {withJournal}=journalPackage();
 return withJournal(process.env.GITHUB_REPOSITORY,async j=>{
  const head=mode==="initialize"?await initialize(j):await j.latest();
  if(mode==="verify"){
   if(!head||head.value.pending)throw Error("State publication is unresolved");
   console.log("Verified Drive state revision "+head.sequence+" ("+head.digest+")");
   return;
  }
  await restoreHead(head,directory);
 });
}
function credentials(e){
 if(!e.GH_TOKEN)throw Error("Repository write token required");
 return {...e,GIT_CONFIG_COUNT:"1",GIT_CONFIG_KEY_0:"http.https://github.com/.extraheader",GIT_CONFIG_VALUE_0:"AUTHORIZATION: basic "+Buffer.from("x-access-token:"+e.GH_TOKEN).toString("base64")};
}
async function publicCommit(directory,before){
 if(!sha(before)||remoteHead("main")!==before)throw Error("Public branch changed after preparation");
 git(["fetch","--quiet","--no-tags","origin","refs/heads/main"]);
 if(git(["rev-parse","FETCH_HEAD"])!==before)throw Error("Public branch moved during preparation");
 // Reject state, symlinks and other unsafe entries without interpreting file contents.
 async function validate(dir){for(const entry of await fs.readdir(dir,{withFileTypes:true})){if(entry.name.toLowerCase()===".git"||entry.isSymbolicLink())throw Error("Unsafe staged public entry");if(entry.isDirectory())await validate(path.join(dir,entry.name));else if(!entry.isFile())throw Error("Unsafe staged public file");}}
 await validate(directory);
 for(const name of ["state",".ci-state"])if(fss.existsSync(path.join(directory,name)))throw Error("State must never be published to main");
 const temp=await fs.mkdtemp(path.join(os.tmpdir(),"public-index-"));
 try{
  const env={...process.env,GIT_INDEX_FILE:path.join(temp,"index")};
  git(["read-tree","--empty"],{env});git(["--work-tree="+path.resolve(directory),"add","--force","--all","--",":/"],{env});
  const tree=git(["write-tree"],{env});
  if(tree===git(["rev-parse",before+"^{tree}"]))return before;
  return git(["-c","user.name=github-actions[bot]","-c","user.email=41898282+github-actions[bot]@users.noreply.github.com","commit-tree",tree,"-p",before,"-m","Publish generated repository output"],{env});
 }finally{await fs.rm(temp,{recursive:true,force:true});}
}
async function publish(mainDir,stagedState,before){
 accepted();
 const {withJournal,collect}=journalPackage();
 return withJournal(process.env.GITHUB_REPOSITORY,async j=>{
  const head=await j.latest();
  if(!head||head.value.pending)throw Error("State is not ready for public publication");
  const original=await collect("build/state"),next=await collect(stagedState);
  const current=head.value.files;
  for(const name of new Set([...Object.keys(original),...Object.keys(current)]))
   if(original[name]!==current[name]&&!name.startsWith("devforum/uploads/"))throw Error("Unexpected concurrent state change: "+name);
  // Only the renderer's two state records may replace live data. Preserve all receipt records.
  const merged={...current};
  for(const [name,bytes] of Object.entries(next)){
   if(["devforum/main.json","benchmarks/latest.json"].includes(name))merged[name]=bytes;
   else throw Error("Unexpected staged state entry: "+name);
  }
  if(!next["devforum/main.json"]||!next["benchmarks/latest.json"])throw Error("Incomplete publication state");
  const after=await publicCommit(mainDir,before);
  accepted();
  if(after===before){await j.update(head.digest,merged);console.log("Public tree unchanged; verified state");return;}
  // Durable intent is written before Git push. Recovery uses the exact public ref.
  await j.prepare(head.digest,before,after,merged);
  if(remoteHead("main")!==before)throw Error("Public branch moved after state preparation");
  git(["push","--force-with-lease=refs/heads/main:"+before,"origin",after+":refs/heads/main"],{env:credentials(process.env)});
  if(remoteHead("main")!==after)throw Error("Public branch update could not be verified");
  await j.recover(after);
  console.log("Published "+after+" and verified matching authoritative state");
 });
}
async function main(){
 const [mode,a,b,c]=process.argv.slice(2);
 if(mode==="check"){accepted();console.log("Accepted source revision");}
 else if(["initialize","load","verify"].includes(mode))await state(mode,a);
 else if(mode==="publish"&&a&&b&&c)await publish(a,b,c);
 else throw Error("Unknown state operation");
}
module.exports={accepted,restoreHead,initialize,publicCommit,publish};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
