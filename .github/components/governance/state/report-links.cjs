"use strict";
const fs=require("node:fs");
const {execFileSync}=require("node:child_process");
const config=JSON.parse(fs.readFileSync("config/reporting/publish.json","utf8"));
const git=args=>execFileSync("git",args,{encoding:"utf8",timeout:15000,stdio:["ignore","pipe","pipe"]});
const read=(head,file)=>JSON.parse(git(["show",head+":state/"+file]));
const id=value=>/^[1-9]\d{0,19}$/.test(String(value??""));
try{
 git(["fetch","--quiet","--no-tags","origin","refs/heads/main"]);
 const head=git(["rev-parse","FETCH_HEAD"]).trim();
 try{
  const {universeId}=read(head,"roblox/testing.json");
  if(id(universeId))config.jobs.experience.links.unshift({label:"Configure this experience",url:"https://create.roblox.com/dashboard/creations/experiences/"+universeId+"/overview"});
 }catch{}
 try{
  const {assetId}=read(head,"roblox/assets/registry.json");
  if(id(assetId))config.jobs.roblox.links.unshift({label:"Inspect Creator Store model",url:"https://create.roblox.com/store/asset/"+assetId});
 }catch{}
 try{
  const {destination}=read(head,"devforum/main.json");
  if(id(destination?.topicId))config.jobs.branches.links.unshift({label:"Inspect current topic signed out",url:"https://devforum.roblox.com/t/"+destination.topicId});
 }catch{}
}catch{console.warn("State links unavailable; using generic repair links");}
fs.mkdirSync("build",{recursive:true});
fs.writeFileSync("build/publication-report.json",JSON.stringify(config,null,2)+"\n");
