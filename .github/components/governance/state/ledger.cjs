"use strict";
const fs=require("node:fs"),os=require("node:os"),path=require("node:path"),{execFileSync}=require("node:child_process");
const MAIN="main",LEDGER="ci-state",sha=s=>/^[a-f0-9]{40}$/.test(s||"");
const identity=["-c","user.name=github-actions[bot]","-c","user.email=41898282+github-actions[bot]@users.noreply.github.com"];
function repository({cwd=process.cwd(),remote="origin",env=process.env}={}){
 function git(args,extra={},binary=false){
  try{return execFileSync("git",args,{cwd,env:{...env,GIT_TERMINAL_PROMPT:"0",...extra},encoding:binary?null:"utf8",maxBuffer:64*1024*1024,timeout:120000,stdio:["ignore","pipe","pipe"]});}
  catch(e){throw Error("Git "+args[0]+" failed ("+(e.status??e.code??"unknown")+")");}
 }
 function heads(){
  const lines=git(["ls-remote",remote,"refs/heads/"+MAIN,"refs/heads/"+LEDGER]).trim().split("\n").filter(Boolean),result={};
  for(const line of lines){const m=/^([a-f0-9]{40})\s+refs\/heads\/(main|ci-state)$/.exec(line);if(!m||result[m[2]])throw Error("Invalid publication ref response");result[m[2]]=m[1];}
  if(!result[MAIN])throw Error("Public main ref is missing");
  return result;
 }
 function fetch(branch,expected){if(!sha(expected))throw Error("Invalid expected ref");git(["fetch","--quiet","--no-tags",remote,"refs/heads/"+branch]);if(git(["rev-parse","FETCH_HEAD"]).trim()!==expected)throw Error("Publication ref moved");}
 function paths(ref){return git(["ls-tree","--name-only",ref]).trim().split("\n").filter(Boolean);}
 function index(run){const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"registry-index-"));try{return run({GIT_INDEX_FILE:path.join(tmp,"index")});}finally{fs.rmSync(tmp,{recursive:true,force:true});}}
 function commit(tree,parent,message){
  if(parent&&git(["rev-parse",parent+"^{tree}"]).trim()===tree)return parent;
  return git([...identity,"commit-tree",tree,...(parent?["-p",parent]:[]),"-m",message]).trim();
 }
 function assertClean(main,ledger){
  if(paths(main).some(x=>x==="state"||x===".ci-state"))throw Error("Unexpected active state on public main");
  if(JSON.stringify(paths(ledger))!==JSON.stringify(["state"]))throw Error("Unexpected ledger root");
 }
 function push(main,ledger){git(["push","--atomic",remote,main+":refs/heads/"+MAIN,ledger+":refs/heads/"+LEDGER]);}
 function cutover(expected){
  const current=heads();
  if(current[LEDGER]){
   fetch(MAIN,current[MAIN]);fetch(LEDGER,current[LEDGER]);assertClean(current[MAIN],current[LEDGER]);return {main:current[MAIN],ledger:current[LEDGER],changed:false};
  }
  if(!sha(expected)||current[MAIN]!==expected)throw Error("Verified backup no longer matches main");
  fetch(MAIN,expected);
  const roots=paths(expected);
  if(!roots.includes("state")||roots.includes(".ci-state"))throw Error("Expected one existing state root; reconcile before migration");
  const publicTree=index(e=>{git(["read-tree",expected],e);git(["rm","-r","--cached","-f","--ignore-unmatch","state"],e);return git(["write-tree"],e).trim();});
  const ledgerTree=index(e=>{git(["read-tree","--empty"],e);git(["read-tree","--prefix=state/",expected+":state"],e);git(["rm","-r","--cached","-f","--ignore-unmatch","state/benchmarks/history"],e);return git(["write-tree"],e).trim();});
  const main=commit(publicTree,expected,"Move CI state out of public distribution"),ledger=commit(ledgerTree,null,"Initialize publication ledger from "+expected);
  assertClean(main,ledger);
  if(heads()[MAIN]!==expected||heads()[LEDGER])throw Error("Publication refs changed before migration");
  push(main,ledger);
  return {main,ledger,changed:true};
 }
 function validateTree(dir){const root=fs.lstatSync(dir);if(!root.isDirectory()||root.isSymbolicLink())throw Error("Invalid staged directory");for(const entry of fs.readdirSync(dir,{withFileTypes:true})){if(entry.name.toLowerCase()===".git"||entry.isSymbolicLink())throw Error("Unsafe staged entry");if(entry.isDirectory())validateTree(path.join(dir,entry.name));else if(!entry.isFile())throw Error("Unsafe staged file");}}
 function stage(dir){dir=path.resolve(dir);validateTree(dir);return index(e=>{git(["read-tree","--empty"],e);git(["--work-tree="+dir,"add","--force","--all","--",":/"],e);return git(["write-tree"],e).trim();});}
 function publish({mainDir,ledgerDir,expectedMain,expectedLedger}){
  if(!sha(expectedMain)||!sha(expectedLedger))throw Error("Expected immutable main and ledger revisions");
  const current=heads();if(current[MAIN]!==expectedMain||current[LEDGER]!==expectedLedger)throw Error("Publication refs changed after preparation");
  fetch(MAIN,expectedMain);fetch(LEDGER,expectedLedger);assertClean(expectedMain,expectedLedger);
  const main=commit(stage(mainDir),expectedMain,"Publish generated repository output"),ledger=commit(stage(ledgerDir),expectedLedger,"Reconcile publication ledger");
  assertClean(main,ledger);
  push(main,ledger);
  return {main,ledger,changed:main!==expectedMain||ledger!==expectedLedger};
 }
 return {heads,cutover,publish};
}
function main(){
 const e=process.env;
 if(e.GITHUB_ACTIONS!=="true"||e.ACT==="true"||!["push","workflow_dispatch"].includes(e.GITHUB_EVENT_NAME)||!e.CI_DEFAULT_BRANCH||e.GITHUB_REF!=="refs/heads/"+e.CI_DEFAULT_BRANCH||[MAIN,LEDGER].includes(e.CI_DEFAULT_BRANCH))throw Error("Trusted authored default branch required");
 if(!e.GH_TOKEN)throw Error("Repository write token required");
 const env={...e,GIT_CONFIG_COUNT:"1",GIT_CONFIG_KEY_0:"http.https://github.com/.extraheader",GIT_CONFIG_VALUE_0:"AUTHORIZATION: basic "+Buffer.from("x-access-token:"+e.GH_TOKEN).toString("base64")};
 const api=repository({env});
 const [op,...args]=process.argv.slice(2);
 if(op==="cutover")console.log(JSON.stringify(api.cutover(args[0])));
 else if(op==="publish")console.log(JSON.stringify(api.publish({mainDir:args[0],ledgerDir:args[1],expectedMain:args[2],expectedLedger:args[3]})));
 else throw Error("Unknown ledger operation");
}
module.exports={repository};
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exitCode=1;}}
