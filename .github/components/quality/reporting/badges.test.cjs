"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {load,url,inventory,properties}=require("./badges.cjs");
const snapshot=require("../../../../tests/ci/fixtures/badge-theme.json");
test("theme slots drive solid badges while content stays local",()=>{
 const u=new URL(url(snapshot,{label:"download",value:"its free",icon:"lu:Download",slot:"distribution.1"}));
 assert.equal(u.searchParams.get("color"),snapshot.theme.groups.distribution["1"].color);
 assert.equal(u.searchParams.has("split"),false);
 assert.equal(u.searchParams.has("gradient"),false);
 assert.throws(()=>properties(snapshot,"unknown.1"),/Unknown/);
 const v=inventory(snapshot,require("../../../../content/images/badges/sources.json"),"owner/repo");
 assert.match(v.github.stars,/github\/owner\/repo\/stars.svg/);
 assert.match(v.static.stars,/badge\/validate/);
 assert.equal(Object.keys(v.static).length,8);
});
test("one immutable configuration revision and no credentials in requests",async()=>{
 const calls=[];
 const actual=await load("owner/repo",{resolveRevision:async()=>snapshot.revision,request:async(u,opts)=>{calls.push(u);assert.equal(opts.credentials,"omit");return {ok:true,json:async()=>u.endsWith("badges.json")?snapshot.config:snapshot.theme};}});
 assert.deepEqual(actual,snapshot);
 assert.ok(calls.every(u=>u.includes(snapshot.revision)));
});
