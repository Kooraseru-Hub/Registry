"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {resolve}=require("./resolve.cjs");
function fixture(t){
 const root=fs.mkdtempSync(path.join(os.tmpdir(),"registry-state-"));t.after(()=>fs.rmSync(root,{recursive:true,force:true}));
 const directory=path.join(root,"state"),output=path.join(root,"resolved");fs.mkdirSync(directory);
 for(const [name,data] of [["roblox/registry.json",{name:"Example"}],["devforum/main.json",{enabled:true}]]){
  const file=path.join(root,"config/publishing",name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(data));
 }
 const commit="a".repeat(40), key="b".repeat(64);
 const legacy={read:name=>name.endsWith("devforum.json")?{destination:{topicId:42,postId:7},uploads:{banner:"upload://abc.png"},render:{},charts:[]}:name.endsWith("measurement.json")?{commit,started:"2026-01-01",version:"1",runtime:"Roblox Open Cloud"}:{key,state:"pending"},receipts:()=>[key+".json"]};
 return {root,directory,output,legacy,key,configRoot:root};
}
test("one-time adoption resolves existing identities and preserves receipts",t=>{
 const f=fixture(t);assert.equal(resolve(f).adopted,true);
 const read=file=>JSON.parse(fs.readFileSync(path.join(f.directory,file)));
 assert.equal(read("devforum/main.json").destination.topicId,42);
 assert.equal(read("devforum/main.json").render,undefined);
 assert.equal(read("devforum/releases/"+f.key+".json").state,"pending");
 assert.equal(JSON.parse(fs.readFileSync(path.join(f.output,"roblox/registry.json"))).assetId,"83203149398671");
 fs.rmSync(f.output,{recursive:true});assert.equal(resolve({...f,legacy:undefined}).adopted,false);
});
test("partial state is never silently re-adopted",t=>{
 const f=fixture(t);fs.writeFileSync(path.join(f.directory,"unexpected"),"x");
 assert.throws(()=>resolve(f),/ENOENT/);
});
test("missing state without an explicit migration fails",t=>{
 const f=fixture(t);assert.throws(()=>resolve({...f,legacy:undefined}),/explicit adoption/);
});

test("custom experience resolves logical identity without authoring numeric IDs",t=>{
 const f=fixture(t);
 fs.writeFileSync(path.join(f.configRoot,"config/publishing/roblox/registry.json"),JSON.stringify({name:"Example",tryExperience:{mode:"custom",place:"testing",visibility:"public"}}));
 resolve(f);
 const model=JSON.parse(fs.readFileSync(path.join(f.output,"roblox/registry.json")));
 const experience=JSON.parse(fs.readFileSync(path.join(f.output,"roblox/experience.json")));
 assert.equal(model.tryPlaceId,experience.placeId);
 assert.equal(model.tryExperience,undefined);
 assert.equal(experience.visibility,"public");
 assert.equal(experience.placeId,JSON.parse(fs.readFileSync(path.join(f.directory,"roblox/testing.json"))).placeId);
});
