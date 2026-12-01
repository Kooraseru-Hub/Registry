"use strict";
const {execFileSync}=require("node:child_process"),fs=require("node:fs");
function select(repository,run=execFileSync){
 if(!/^[\w.-]+\/[\w.-]+$/.test(repository||""))throw Error("Invalid state repository");
 const lines=run("git",["ls-remote","https://github.com/"+repository+".git","refs/heads/main","refs/heads/ci-state"],{encoding:"utf8",timeout:20000,stdio:["ignore","pipe","pipe"]}).trim().split("\n").filter(Boolean);
 const refs=new Set();
 for(const line of lines){const m=/^[a-f0-9]{40}\s+refs\/heads\/(main|ci-state)$/.exec(line);if(!m||refs.has(m[1]))throw Error("Invalid state ref response");refs.add(m[1]);}
 if(!refs.has("main"))throw Error("Missing public main");
 return refs.has("ci-state")?"ci-state":"main";
}
module.exports={select};
if(require.main===module){try{fs.appendFileSync(process.env.GITHUB_OUTPUT,"name="+select(process.env.GITHUB_REPOSITORY)+"\n");}catch(e){console.error(e.message);process.exitCode=1;}}
