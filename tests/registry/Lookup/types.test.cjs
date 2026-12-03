"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const {spawnSync}=require("node:child_process");

const root=path.resolve(__dirname,"../../..");
const relative="tests/registry/Lookup/GeneratedNegative.luau";
const file=path.join(root,relative);
function compile(relative) {
    const result=spawnSync(process.execPath,["dependencies/packages/checks/preflightChecker/index.ts","--compile-file"],{
        cwd:root,encoding:"utf8",input:JSON.stringify({file:relative}),timeout:30000,maxBuffer:8*1024*1024,
    });
    assert.ifError(result.error);
    assert.equal(result.signal,null);
    const output=(result.stdout||"")+"\n"+(result.stderr||"");
    assert.match(output,/::preflight-stage::Roblox Luau/);
    return {output,errors:output.split(/\r?\n/).filter(line=>/:\d+:\d+: error: \[Roblox Luau\]/.test(line))};
}
test("production Registry and positive lookup fixtures pass checked analysis",()=>{
    for(const relative of ["source/Registry.luau","tests/registry/Lookup/CastFree.luau"]){
        const {output,errors}=compile(relative);
        assert.deepEqual(errors,[],"Unexpected diagnostics:\n"+output);
    }
});
test("real Registry constructor rejects an unknown singleton key",()=>{
    const source=[
        "--!strict",
        'const Registry = require("@game/ReplicatedStorage/Registry")',
        "const registry = Registry.Register({ Count = 1, Enabled = false })",
        'registry:Get("Count")',
        'registry:Get("Missing")',
        'const typed: Registry.Registry<"Count" | "Enabled"> = registry',
        'typed:Get("Missing")',
        'const control: number = "not a number"',
        "return registry, control",
        "",
    ].join("\n");
    fs.writeFileSync(file,source,{flag:"wx"});
    try{
        const {output,errors}=compile(relative);
        const at=n=>errors.filter(line=>new RegExp("GeneratedNegative\\.luau(?: \\[[^\\]]+\\])?:"+n+":\\d+: error: \\[Roblox Luau\\]").test(line));
        assert.ok(at(8).length,"Analyzer did not report the independent type-error control:\n"+output);
        assert.ok(at(7).length,"Analyzer did not reject a key on an explicitly typed Registry:\n"+output);
        assert.ok(at(5).length,"Inferred Registry accepts an unregistered key:\n"+output);
        assert.ok(errors.every(line=>/GeneratedNegative\.luau(?: \[[^\]]+\])?:(5|7|8):\d+: error: \[Roblox Luau\]/.test(line)),"Unexpected compiler diagnostics:\n"+output);
    }finally{fs.rmSync(file,{force:true});}
});
