"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),path=require("node:path");
const {spawnSync}=require("node:child_process");
const root=path.resolve(__dirname,"../..");
test("typed tooling consumers validate decoded data without live publication",()=>{
    const lute=path.join(root,"dependencies/managed/bin/lute",process.platform==="win32"?"lute.exe":"lute");
    const result=spawnSync(lute,["run","tests/ci/tooling-types.luau"],{cwd:root,encoding:"utf8",timeout:30000});
    assert.ifError(result.error);
    assert.equal(result.status,0,(result.stdout||"")+"\n"+(result.stderr||""));
    assert.match(result.stdout,/Tooling type contracts passed/);
});
