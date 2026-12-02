"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {spawnSync}=require("node:child_process");

const root=path.resolve(__dirname,"../../..");
const relative="tests/registry/Lookup/GeneratedNegative.luau";
const file=path.join(root,relative);

test("real Registry constructor rejects an unknown singleton key",()=>{
    const source=[
        "--!strict",
        'const Registry = require("@game/ReplicatedStorage/Registry")',
        "const registry = Registry.Register({ Count = 1, Enabled = false })",
        'registry:Get("Count")',
        'registry:Get("Missing")',
        "return registry",
        "",
    ].join("\n");
    fs.writeFileSync(file,source,{flag:"wx"});
    try{
        const result=spawnSync(process.execPath,["dependencies/packages/checks/preflightChecker/index.ts","--compile-file"],{
            cwd:root,encoding:"utf8",input:JSON.stringify({file:relative}),timeout:60000,maxBuffer:8*1024*1024,
        });
        assert.ifError(result.error);
        const output=(result.stdout||"")+"\n"+(result.stderr||"");
        const errors=output.split(/\r?\n/).filter(line=>/:\d+:\d+: error: \[Roblox Luau\]/.test(line));
        assert.ok(errors.length>0,"Expected a compiler diagnostic, not a widened string key:\n"+output);
        assert.ok(errors.every(line=>/GeneratedNegative\.luau:5:\d+: error: \[Roblox Luau\]/.test(line)),"Unexpected compiler diagnostics:\n"+output);
        assert.ok(errors.some(line=>/Missing|Count|Enabled/.test(line)),"Expected a key mismatch:\n"+output);
    }finally{fs.rmSync(file,{force:true});}
});
