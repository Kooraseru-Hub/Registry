"use strict";
const fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict");
const {execFileSync}=require("node:child_process");
const packages=path.resolve("dependencies/managed/packages/ci-packages");
const run=(file,args)=>execFileSync(process.execPath,[file,...args],{encoding:"utf8",stdio:["ignore","pipe","inherit"],timeout:120000,env:{PATH:process.env.PATH,HOME:process.env.HOME,GITHUB_REPOSITORY:process.env.GITHUB_REPOSITORY}});
assert.ok(fs.statSync("build/rehearsal/pages/index.html").size>0,"Missing staged Pages index");
assert.ok(fs.statSync("build/github/releases/index.json").size>0,"Missing release index");
assert.ok(fs.statSync("build/github/branches").isDirectory(),"Missing generated branches");
// The same publisher commands used in production, without --publish.
console.log(run(path.join(packages,"releases/publish.mjs"),["--index","build/github/releases/index.json","--repository",process.env.GITHUB_REPOSITORY]));
console.log(run(path.join(packages,"repository/branches.mjs"),["--directory","build/github/branches","--repository",process.env.GITHUB_REPOSITORY,"--default-branch",process.env.GITHUB_BASE_REF||"source"]));
// Registry uses state-resolved publication records. The model and topic
// rehearsals run in the model/releases, branches and release-post jobs.
// The aggregate also exercises the exact staged assets used for storage.
const model="build/rehearsal/model/Registry.rbxm";
assert.ok(fs.statSync(model).size>0,"Missing staged Roblox model");
const {inspect}=require(path.join(packages,"roblox/publish.cjs"));
inspect(fs.readFileSync(model),"83203149398671","Registry");
console.log("Registry publication artifacts and offline adapters verified; no external writes attempted");
