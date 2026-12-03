"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {select}=require("./publication-plan.cjs");
const sha="a".repeat(40),base={current:sha,requested:sha};
test("infrastructure-only pushes validate without publication",()=>{
 assert.equal(select("push",{...base,files:[".github/workflows/publish.yml","dependencies/packages/checks/run.cjs"]}).automatic,false);
 for(const file of ["source/Registry.luau","releases/2.1.0/release.json","config/publishing/releases/settings.json","content/devforum/main/topic.md","tests/registry/benchmarks/Matrix.luau"])assert.equal(select("push",{...base,files:[file]}).automatic,true);
});
test("manual writes require exact current approval and default rehearsal is read-only",()=>{
 assert.equal(select("workflow_dispatch",{...base,target:"rehearse"}).target,"rehearse");
 assert.throws(()=>select("workflow_dispatch",{...base,target:"roblox",confirm:false,revision:sha}),/confirmation/);
 assert.throws(()=>select("workflow_dispatch",{...base,target:"roblox",confirm:true,revision:"b".repeat(40)}),/confirmation/);
 assert.throws(()=>select("push",{...base,current:"b".repeat(40)}),/advanced/);
 assert.equal(select("workflow_dispatch",{...base,target:"storage",confirm:true,revision:sha}).target,"storage");
});

test("source milestone automation selects only changed version records",()=>{
 const {milestoneVersions}=require("./publication-plan.cjs");
 assert.deepEqual(milestoneVersions(["config/issues/milestones/records/2.1.0.json","config/issues/milestones/records/2.1.0.json","config/issues/milestones/records/.gitkeep","releases/2.0.0/release.json"]),["2.1.0"]);
});

test("Creator Store requires a full release at exactly the accepted source revision",()=>{
 const {stableReleaseTag}=require("./publication-plan.cjs");
 const other="b".repeat(40);
 const stable={tag:"2.0.0",commit:other,prerelease:false};
 const preview={tag:"2.1.0",commit:sha,prerelease:true};
 assert.equal(stableReleaseTag({releases:[stable,preview]},sha),"");
 assert.equal(stableReleaseTag({releases:[stable,preview]},other),"2.0.0");
 assert.equal(stableReleaseTag({releases:[{...preview,tag:"2.1.0-rc.1",prerelease:false}]},sha),"");
 assert.equal(stableReleaseTag({releases:[{...preview,prerelease:false}]},sha),"2.1.0");
 assert.throws(()=>stableReleaseTag({releases:[{...preview,prerelease:undefined}]},sha),/Invalid/);
});
