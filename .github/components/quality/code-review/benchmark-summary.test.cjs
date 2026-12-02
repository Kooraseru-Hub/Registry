"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {valid,address,section,fromComment,replaceSection,discover}=require("./benchmark-summary.cjs");
const context={repository:"owner/repo",pr:"42",head:"a".repeat(40),base:"b".repeat(40),repositoryId:"123"};
const url="https://r123-bench-pr-42.example.pages.dev/owner/repo/";
const phase=names=>({baseline:2,candidate:1.8,ratio:0.9,groups:names.map(name=>({name,baseline:2,candidate:1.8,ratio:0.9}))});
const receipt={schema:1,repository:context.repository,pr:42,head:context.head,base:context.base,run:"99",engine:"0.7.123",tasks:12,version:"1",
    phases:{cold:phase(["Arithmetic","Table","Mixed"]),warm:phase(["Sequential","Shuffled","Hot subset"])}};
test("only matching revision receipts produce a flat two-column chart grid",()=>{
    assert.ok(valid(receipt,context));assert.ok(address(url,context));
    const content=section({url,receipt});
    assert.doesNotMatch(content,/<details|<summary|<a\b|shieldcn|<sub>/i);
    assert.equal((content.match(/!\[/g)||[]).length,8);
    const chartRows=content.split("\n").filter(line=>line.startsWith("| !["));
    assert.equal(chartRows.length,4);
    for(const [index,kind] of ["base","head","diff","bars"].entries()){
        assert.ok(chartRows[index].includes("/cold-"+kind+".svg)"));
        assert.ok(chartRows[index].includes("/warm-"+kind+".svg)"));
    }
    assert.match(content,/cold-diff\.svg/);assert.match(content,/warm-bars\.svg/);
    assert.deepEqual(fromComment(content,context),{url,receipt});
    assert.equal(fromComment(content,{...context,base:"c".repeat(40)}),null);
    assert.equal(fromComment(content,{...context,head:"c".repeat(40)}),null);
    assert.equal(address(url.replace("r123","r124"),context),false);
    const body=replaceSection("Header\n## Validation\nPassed\n## Benchmarks\nOld",content);
    assert.ok(body.indexOf("## Benchmarks")<body.indexOf("## Validation"));
    assert.equal((body.match(/## Benchmarks/g)||[]).length,1);
    assert.match(body,/Passed/);
});
test("discover only revision-matched data on separate benchmark alias",async()=>{
    const request=async(address)=>{assert.equal(address,url+"manifest.json");return Response.json(receipt);};
    assert.deepEqual(await discover("https://r123-pr-42.example.pages.dev/owner/repo/",context,request),{url,receipt});
    assert.equal(await discover("https://r123-pr-42.example.pages.dev/owner/repo/",{...context,base:"c".repeat(40)},request),null);
});
