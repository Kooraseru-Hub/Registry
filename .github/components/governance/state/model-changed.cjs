"use strict";
const {execFileSync,spawnSync}=require("node:child_process");
const assert=require("node:assert/strict");
const config="config/publishing/roblox/registry.json";
function identity(value){return [value.type,value.name,value.source];}
function changed(before,after,{cwd=process.cwd()}={}){
 for(const rev of [before,after])assert.match(rev,/^[a-f0-9]{40}$/);
 const args=["diff","--quiet",before,after,"--","source/",".github/components/source/build/archive.sh"];
 const result=spawnSync("git",args,{cwd,stdio:"ignore"});
 if(result.error||![0,1].includes(result.status))throw Error("Could not compare model source");
 if(result.status===1)return true;
 const read=rev=>JSON.parse(execFileSync("git",["show",rev+":"+config],{cwd,encoding:"utf8"}));
 return JSON.stringify(identity(read(before)))!==JSON.stringify(identity(read(after)));
}
module.exports={changed,identity};
if(require.main===module){
 try{console.log(changed(...process.argv.slice(2)));}
 catch(error){console.error(error.message);process.exitCode=1;}
}
