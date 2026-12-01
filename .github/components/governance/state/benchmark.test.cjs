"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),{decide,verifyPrivate,destinationIdentity}=require("./benchmark.cjs");
const demo={universeId:"12",placeId:"34"},testing={schemaVersion:1,universeId:"56",placeId:"78"};
const last={commit:"a".repeat(40),benchmarkUniverseId:"56",benchmarkPlaceId:"78"};
const options={demo,testing,last,commit:"b".repeat(40),paths:["source/"]};
test("missing private benchmark never adopts the demo; unchanged inputs avoid cloud work",()=>{
 assert.equal(decide({...options,testing:null}).status,"setup-required");
 assert.throws(()=>decide({...options,testing:{schemaVersion:1,...demo}}),/demonstration/);
 assert.equal(decide({...options,compare:()=>false}).status,"unchanged");
 assert.equal(decide({...options,compare:()=>true}).status,"measure");
 assert.equal(decide({...options,last:null}).status,"measure");
 assert.equal(decide({...options,last:{commit:last.commit}}).status,"measure");
});
test("only a verified private root place can be adopted",async()=>{
 const request=visibility=>async url=>Response.json(url.endsWith("/places/78")?{path:"universes/56/places/78",root:true}:{path:"universes/56",rootPlace:"universes/56/places/78",visibility});
 assert.equal(await verifyPrivate(testing,demo,{key:"test",request:request("PRIVATE")}),testing);
 await assert.rejects(verifyPrivate(testing,demo,{key:"test",request:request("PUBLIC")}),/private/);
 await assert.rejects(verifyPrivate(testing,demo,{key:"test",request:async()=>new Response(null,{status:403})}),/ACCESS_DENIED/);
});

test("destination is declared once in source configuration, never a manual benchmark trigger",()=>{
 assert.equal(destinationIdentity({universeId:"",placeId:""}),null);
 assert.deepEqual(destinationIdentity({universeId:"56",placeId:"78"}),testing);
 assert.throws(()=>destinationIdentity({universeId:"56",placeId:""}),/both destination IDs/);
});
