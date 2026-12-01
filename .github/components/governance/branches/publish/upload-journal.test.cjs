"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{identity,journal,authorizeReceipt}=require("./upload-journal.cjs");
const png=Buffer.from([137,80,78,71,13,10,26,10]);
test("artwork reservations survive an interrupted upload and completed receipts reuse the original reference",async()=>{
 let saved=null,writes=0;
 const io={read:async()=>saved,write:async(record,expected)=>{assert.equal(expected,saved?.sha??null);saved={record,sha:String(++writes)};}};
 const {record}=identity(42,"creatorstore",png);
 assert.deepEqual(await journal("reserve",io,record),{status:"reserved"});
 await assert.rejects(journal("reserve",io,record),/ACTION_REQUIRED/);
 assert.equal(writes,1);
 await journal("complete",io,record,"upload://abc.png");
 assert.deepEqual(await journal("reserve",io,record),{status:"uploaded",reference:"upload://abc.png"});
 assert.equal(writes,2);
 await assert.rejects(journal("complete",io,record,"upload://other.png"),/different reference/);
 assert.notEqual(identity(42,"creatorstore",png).name,identity(43,"creatorstore",png).name);
});

test("stale publication may record a completed reservation but cannot reserve new artwork",()=>{
 const stale=()=>{throw Error("Stale source revision");};
 assert.throws(()=>authorizeReceipt("reserve",{},stale,false),/Stale source revision/);
 assert.doesNotThrow(()=>authorizeReceipt("complete",{},stale,false));
 assert.throws(()=>authorizeReceipt("complete",{},stale,true),/fixture/);
 assert.throws(()=>authorizeReceipt("unknown",{},stale,false),/Unknown/);
});
test("completion cannot invent an upload without a durable reservation",async()=>{
 const {record}=identity(42,"registry-cold-matrix",png);
 const io={read:async()=>null,write:async()=>assert.fail("must not write")};
 await assert.rejects(journal("complete",io,record,"upload://abc.png"),/Missing upload reservation/);
});
