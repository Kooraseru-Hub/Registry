"use strict";
const {execFileSync,spawnSync}=require("node:child_process");
const assert=require("node:assert/strict");
const config="config/publishing/roblox/registry.json";
const resource="config/publishing/roblox/assets/registry";
function identity(value){return [value.type,value.name,value.source];}
function changed(before,after,{cwd=process.cwd()}={}){
 for(const rev of [before,after])assert.match(rev,/^[a-f0-9]{40}$/);
 const args=["diff","--quiet",before,after,"--","source/",".github/components/source/build/archive.sh"];
 const result=spawnSync("git",args,{cwd,stdio:"ignore"});
 if(result.error||![0,1].includes(result.status))throw Error("Could not compare model source");
 if(result.status===1)return true;
 const read=rev=>{
  const git=file=>execFileSync("git",["show",rev+":"+file],{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]});
  const exists=spawnSync("git",["cat-file","-e",rev+":"+resource+"/settings.json"],{cwd,stdio:"ignore"});
  if(exists.status===0)return {...JSON.parse(git(resource+"/settings.json")),name:git(resource+"/name.txt").replace(/\r\n/g,"\n").replace(/\n$/,"")};
  return JSON.parse(git(config)); // historical commits before resource-directory migration
 };
 return JSON.stringify(identity(read(before)))!==JSON.stringify(identity(read(after)));
}
module.exports={changed,identity};
if(require.main===module){
 try{console.log(changed(...process.argv.slice(2)));}
 catch(error){console.error(error.message);process.exitCode=1;}
}
