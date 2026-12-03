"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"../..");
test("typed tooling consumers validate decoded data without live publication",()=>{
    const lute=path.join(root,"dependencies/managed/bin/lute",process.platform==="win32"?"lute.exe":"lute");
    const result=spawnSync(lute,["run","tests/ci/tooling-types.luau"],{cwd:root,encoding:"utf8",timeout:30000});
    assert.ifError(result.error);
    assert.equal(result.status,0,(result.stdout||"")+"\n"+(result.stderr||""));
    assert.match(result.stdout,/Tooling type contracts passed/);
});
test("the six audited tooling files contain no explicit unknown or type assertions",()=>{
    for(const file of [".github/components/governance/branches/build/readmeTemplate.luau",".github/components/governance/branches/build/forumReadme.luau",".github/components/governance/branches/build/branchBuilder.luau",".github/components/distribution/releases/build/releaseBuilder.luau",".github/components/distribution/releases/build/releaseAssets.luau",".github/components/distribution/releases/build/conflictPolicy.luau"]){
        const source=fs.readFileSync(path.join(root,file),"utf8");
        assert.doesNotMatch(source,/\bunknown\b|::/,file);
    }
});
