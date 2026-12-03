"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {select}=require("./publication-plan.cjs");
const sha="a".repeat(40),base={current:sha,requested:sha};
test("infrastructure-only pushes validate without publication",()=>{
 assert.equal(select("push",{...base,files:[".github/workflows/publish.yml","dependencies/packages/checks/run.cjs"]}).automatic,false);
 for(const file of ["source/Registry.luau","config/publishing/releases/records/2.1.0.json","content/devforum/main/topic.md","tests/registry/benchmarks/Matrix.luau"])assert.equal(select("push",{...base,files:[file]}).automatic,true);
});
test("manual writes require exact current approval and default rehearsal is read-only",()=>{
 assert.equal(select("workflow_dispatch",{...base,target:"rehearse"}).target,"rehearse");
 assert.throws(()=>select("workflow_dispatch",{...base,target:"roblox",confirm:false,revision:sha}),/confirmation/);
 assert.throws(()=>select("workflow_dispatch",{...base,target:"roblox",confirm:true,revision:"b".repeat(40)}),/confirmation/);
 assert.throws(()=>select("push",{...base,current:"b".repeat(40)}),/advanced/);
 assert.equal(select("workflow_dispatch",{...base,target:"storage",confirm:true,revision:sha}).target,"storage");
});
