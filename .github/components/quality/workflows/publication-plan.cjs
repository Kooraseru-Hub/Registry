"use strict";
const {execFileSync}=require("node:child_process");
const fs=require("node:fs");
const sha=/^[a-f0-9]{40}$/;
const automaticPath=p=>/^(source\/|content\/|config\/(publishing|branches)\/|config\/benchmarks\.json$|tests\/registry\/benchmarks\/)/.test(p);
function select(event,{target,confirm,revision,current,requested,files=[]}){
 if(!sha.test(current||"")||current!==requested)throw Error("Accepted source advanced or invalid source identity");
 if(event==="push")return {automatic:files.some(automaticPath),target:"automatic"};
 if(event!=="workflow_dispatch")throw Error("Unexpected publication event");
 if(!["rehearse","state","releases","branches","pages","roblox","storage"].includes(target))throw Error("Invalid publication target");
 if(target!=="rehearse"&&(confirm!==true||revision!==current))throw Error("Explicit confirmation of the current source revision is required");
 return {automatic:false,target};
}
function main(){
 const e=process.env;
 if(!sha.test(e.GITHUB_SHA||"")||e.GITHUB_REF!=="refs/heads/"+e.DEFAULT_BRANCH)throw Error("Publication requires the accepted default branch");
 const git=args=>execFileSync("git",args,{encoding:"utf8",stdio:["ignore","pipe","pipe"]});
 const current=git(["ls-remote","origin",e.GITHUB_REF]).trim().split(/\s+/)[0];
 let files=[];
 if(e.GITHUB_EVENT_NAME==="push"){
   if(!sha.test(e.PREVIOUS||"")||/^0+$/.test(e.PREVIOUS))throw Error("Missing accepted predecessor; explicit publication required");
   files=git(["diff","--name-only","-z",e.PREVIOUS,e.GITHUB_SHA]).split("\0").filter(Boolean);
 }
 const plan=select(e.GITHUB_EVENT_NAME,{target:e.TARGET,confirm:e.CONFIRM==="true",revision:e.REVISION,current,requested:e.GITHUB_SHA,files});
 fs.appendFileSync(e.GITHUB_OUTPUT,"automatic="+plan.automatic+"\n");
 console.log(plan.automatic?"Product inputs changed: automatic reconciliation selected":e.GITHUB_EVENT_NAME==="push"?"Infrastructure-only revision: no external writes selected":"Selected "+plan.target);
}
module.exports={select,automaticPath};
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1}}
