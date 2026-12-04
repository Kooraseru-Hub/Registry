"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {sync:send}=require("./summary.cjs");
const theme=require("../../../../tests/ci/fixtures/badge-theme.json");
const sync=(context,request)=>send({...context,theme},request);
const repository="owner/repo",sha="a".repeat(40),pr="42",marker="<!-- template-ci:documentation-preview:v1 -->";
function fixture(){
 const comments=[],writes=[];
 const request=async(method,url,body)=>{
  if(method==="GET"&&url.includes("/pulls/"))return {state:"open",head:{sha},base:{repo:{full_name:repository}}};
  if(method==="GET"&&url.includes("/actions/runs/"))return [{jobs:[{name:"documentation",conclusion:"failure"},{name:"validate",conclusion:"success"}]}];
  if(method==="GET")return comments;
  writes.push(method);
  if(method==="POST")comments.push({id:2,user:{id:41898282},body:body.body});
  else comments.find(x=>x.id===2).body=body.body;
 };
 return {comments,writes,request};
}
test("one bot comment from intake to validated preview",async()=>{
 const f=fixture(),base={repository,sha,pr};
 await sync({...base,status:"pending"},f.request);
 assert.match(f.comments[0].body,/Pending validation/);
 f.comments[0].body=marker+"\n**Website:** [Open preview](https://pr-42.example.pages.dev/owner/repo/)\n**Revision:** ["+sha.slice(0,12)+"](https://github.com/"+repository+"/commit/"+sha+")";
 await sync({...base,status:"success",run:"123"},f.request);
 assert.match(f.comments[0].body,/Open preview/);
 assert.match(f.comments[0].body,/## Validation/);
 assert.match(f.comments[0].body,/## Benchmarks/);
 assert.doesNotMatch(f.comments[0].body,/^### |gradient=|split=true/m);
 assert.equal((f.comments[0].body.match(/#artifacts/g)||[]).length,1);
 await sync({...base,status:"pending"},f.request);
 assert.deepEqual(f.writes,["POST","PATCH"]);
});
test("never reuse stale preview or change human comment",async()=>{
 const f=fixture();
 f.comments.push({id:1,user:{id:9},body:marker});
 await sync({repository,sha,pr,status:"failure",run:"123"},f.request);
 assert.equal(f.comments[0].body,marker);
 assert.doesNotMatch(f.comments[1].body,/pages\.dev/);
 assert.match(f.comments[1].body,/Address failed checks/);
 assert.match(f.comments[1].body,/Failed jobs: `documentation`/);
});

test("App-owned summaries converge without touching human or reacted comments",async()=>{
 const bot={id:358858119,type:"Bot",login:"repo-app[bot]"};
 const rev="\n**Revision:** ["+sha.slice(0,12)+"](https://github.com/"+repository+"/commit/"+sha+")";
 const header=marker+'\n<div align="center">\n  <h2>Pull request summary</h2>\n</div>'+rev;
 const preview=marker+"\n### Documentation preview\n**Website:** [Open preview](https://preview.pages.dev/owner/repo/)"+rev;
 const mk=(id,user,body,total_count=0)=>({id,user,body,reactions:{total_count}});
 const comments=[
  mk(10,bot,header+"\n<!-- **CI:** Pending -->"),
  mk(11,bot,preview),
  mk(12,bot,header+"\n<!-- **CI:** Passed -->"),
  mk(13,{login:"repo-app[bot]",type:"User"},header),
  mk(14,bot,header+"\n<!-- **CI:** Pending -->",1),
 ];
 const calls=[];
 const request=async(method,url,body)=>{
  if(url.includes("/pulls/"))return {state:"open",head:{sha},base:{sha:"b".repeat(40),repo:{full_name:repository}}};
  if(url.includes("/actions/runs/"))return [];
  if(method==="GET"&&url.endsWith("?per_page=100"))return comments;
  const id=Number(url.split("/").at(-1));
  const index=comments.findIndex(c=>c.id===id);
  if(method==="GET")return comments[index];
  calls.push([method,id]);
  if(method==="PATCH")comments[index].body=body.body;
  else if(method==="DELETE")comments.splice(index,1);
  else assert.fail("Unexpected fresh comment");
 };
 const context={repository,sha,pr,status:"success",run:"123",appSlug:"repo-app"};
 await sync(context,request);
 assert.deepEqual(calls,[["PATCH",12],["DELETE",10],["DELETE",11]]);
 assert.match(comments[0].body,/preview\.pages\.dev/);
 assert.deepEqual(comments.map(c=>c.id),[12,13,14]);
 await sync(context,request);
 assert.equal(calls.length,3);
});

test("Registry feedback listens only for completed pull-request runs",()=>{
 const workflow=require("node:fs").readFileSync(".github/workflows/review.yml","utf8");
 assert.match(workflow,/^  workflow_run:\n    workflows:.*\n    types: \[completed\]/m);
});
