"use strict";
const {execFileSync}=require("node:child_process");
const fs=require("node:fs");
const sha=/^[a-f0-9]{40}$/;
const automaticPath=p=>/^(source\/|releases\/|content\/|config\/(publishing|branches)\/|config\/benchmarks\.json$|tests\/registry\/benchmarks\/)/.test(p);
const milestoneVersions=files=>[...new Set(files.flatMap(file=>{
 const match=/^config\/issues\/milestones\/records\/([0-9]+\.[0-9]+\.[0-9]+(?:-[A-Za-z0-9.-]+)?)\.json$/.exec(file);
 return match?[match[1]]:[];
}))].sort();
function select(event,{target,confirm,revision,current,requested,files=[]}){
 if(!sha.test(current||"")||current!==requested)throw Error("Accepted source advanced or invalid source identity");
 if(event==="push")return {automatic:files.some(automaticPath),target:"automatic"};
 if(event!=="workflow_dispatch")throw Error("Unexpected publication event");
 if(!["rehearse","state","releases","branches","pages","roblox","storage"].includes(target))throw Error("Invalid publication target");
 if(target!=="rehearse"&&(confirm!==true||revision!==current))throw Error("Explicit confirmation of the current source revision is required");
 return {automatic:false,target};
}
function stableReleaseTag(index,revision){
 if(!sha.test(revision||"")||!Array.isArray(index?.releases))throw Error("Invalid staged release inventory or revision");
 const current=index.releases.filter(entry=>entry.commit===revision);
 if(current.some(entry=>typeof entry.prerelease!=="boolean"))throw Error("Invalid staged release status");
 const stable=current.filter(entry=>entry.prerelease===false&&/^v?(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(entry.tag));
 if(stable.length>1)throw Error("Multiple full releases target the same revision");
 return stable[0]?.tag||"";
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
 const forum=JSON.parse(fs.readFileSync("config/publishing/devforum/main.json","utf8"));
 const milestones=milestoneVersions(files.filter(file=>fs.existsSync(file)));
 fs.appendFileSync(e.GITHUB_OUTPUT,"milestones="+JSON.stringify(milestones)+"\n");
 fs.appendFileSync(e.GITHUB_OUTPUT,"automatic="+plan.automatic+"\nsync_devforum="+(e.GITHUB_EVENT_NAME==="push"&&forum.sync_on_source!==false)+"\n");
 console.log(plan.automatic?"Product inputs changed: automatic reconciliation selected":e.GITHUB_EVENT_NAME==="push"?"Infrastructure-only revision: no external writes selected":"Selected "+plan.target);
}
module.exports={select,automaticPath,milestoneVersions,stableReleaseTag};
if(require.main===module){try{main()}catch(e){console.error(e.message);process.exitCode=1}}
