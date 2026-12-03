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

test("cache identity, legacy migration and verified reuse preserve the measurement's original commit",async t=>{
 const {matchesPublished,save,load,NAMES}=require("./benchmark-cache.cjs"),fs=require("node:fs/promises"),os=require("node:os"),path=require("node:path"),{createHash}=require("node:crypto");
 const current={key:"e".repeat(64),methodology:1,universeId:"56",placeId:"78"};
 const identify=(commit,testing,methodology)=>({key:commit==="a".repeat(40)&&methodology===1?current.key:"different"});
 assert.equal(matchesPublished(last,current,{identify}),true);
 assert.equal(matchesPublished({...last,fingerprint:"different"},current,{identify}),false);
 assert.equal(matchesPublished(last,{...current,methodology:2},{identify}),false);
 assert.equal(matchesPublished(last,{...current,placeId:"99"},{identify}),false);
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"benchmark-cache-test-"));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const original=path.join(dir,"original"),restored=path.join(dir,"restored");await fs.mkdir(original);
 const measurement={...last,started:"2026-12-01T00:00:00Z",runtime:"Roblox Open Cloud",version:"1"};
 for(const name of NAMES)await fs.writeFile(path.join(original,name),name==="measurement.json"?JSON.stringify(measurement):name);
 const objects=new Map(),hash=x=>createHash("sha256").update(x).digest("hex");
 const store={list:async prefix=>[...objects].filter(([k])=>k.startsWith(prefix+"/")).map(([key,b])=>({key,bytes:b.length})),
 put:async(prefix,file)=>{const bytes=await fs.readFile(file),sha256=hash(bytes),key=prefix+"/"+sha256+"/measurement.json";objects.set(key,bytes);return {key,sha256};},
 get:async(key,file,expected)=>{const bytes=objects.get(key);assert.equal(hash(bytes),expected);await fs.writeFile(file,bytes);}};
 assert.equal(await load(store,current,restored,{identify}),false);
 await save(store,current,original,{identify});
 assert.equal(await load(store,current,restored,{identify}),true);
 for(const name of NAMES)assert.deepEqual(await fs.readFile(path.join(restored,name)),await fs.readFile(path.join(original,name)));
 await assert.rejects(save(store,current,original,{identify}),/already exists/);
});

test("actual Git source tree ignores documentation and CI commits and recognizes a restored implementation",async t=>{
 const {inputs}=require("./benchmark-cache.cjs"),fs=require("node:fs/promises"),os=require("node:os"),path=require("node:path"),{execFileSync}=require("node:child_process");
 const dir=await fs.mkdtemp(path.join(os.tmpdir(),"benchmark-input-test-"));t.after(()=>fs.rm(dir,{recursive:true,force:true}));
 const git=(...args)=>execFileSync("git",args,{cwd:dir,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
 git("init","--quiet");git("config","user.name","Benchmark Test");git("config","user.email","benchmark@example.invalid");
 const commit=()=>{git("add",".");git("commit","--quiet","-m","fixture");return git("rev-parse","HEAD");};
 await fs.mkdir(path.join(dir,"source"));await fs.writeFile(path.join(dir,"source","Registry.luau"),"return 1\n");
 const a=commit(),key=(sha,methodology=1)=>inputs(sha,testing,methodology,{cwd:dir}).key;
 await fs.writeFile(path.join(dir,"README.md"),"Documentation\n");const b=commit();
 await fs.mkdir(path.join(dir,".github"));await fs.writeFile(path.join(dir,".github","ci.yml"),"name: Test\n");const c=commit();
 assert.equal(key(a),key(b));assert.equal(key(a),key(c));assert.notEqual(key(a),key(a,2));
 await fs.writeFile(path.join(dir,"source","Registry.luau"),"return 2\n");const d=commit();assert.notEqual(key(a),key(d));
 await fs.writeFile(path.join(dir,"source","Registry.luau"),"return 1\n");const e=commit();assert.equal(key(a),key(e));
 await fs.mkdir(path.join(dir,"benchmarks"));await fs.writeFile(path.join(dir,"benchmarks","matrix.lua"),"return 1\n");const f=commit();
 await fs.writeFile(path.join(dir,"benchmarks","matrix.lua"),"return 2\n");const g=commit();
 assert.equal(key(f),key(g));
 const harnessKey=sha=>inputs(sha,testing,2,{cwd:dir,paths:["source","benchmarks"]}).key;
 assert.notEqual(harnessKey(f),harnessKey(g));
});

test("benchmark cache rejects untrusted dispatches and accepts an approved source release invocation",()=>{
 const {assertTrusted}=require("./benchmark-cache.cjs");
 const env={GITHUB_ACTIONS:"true",GITHUB_REF:"refs/heads/source"};
 assert.doesNotThrow(()=>assertTrusted({...env,GITHUB_EVENT_NAME:"push"},"source"));
 assert.throws(()=>assertTrusted({...env,GITHUB_EVENT_NAME:"pull_request",BENCHMARK_MANUAL_RELEASE:"true"},"source"),/Trusted/);
 assert.throws(()=>assertTrusted({...env,GITHUB_EVENT_NAME:"workflow_dispatch"},"source"),/Trusted/);
 assert.throws(()=>assertTrusted({...env,GITHUB_EVENT_NAME:"workflow_dispatch",BENCHMARK_MANUAL_RELEASE:"true",GITHUB_REF:"refs/heads/topic"},"source"),/Trusted/);
 assert.doesNotThrow(()=>assertTrusted({...env,GITHUB_EVENT_NAME:"workflow_dispatch",BENCHMARK_MANUAL_RELEASE:"true"},"source"));
});
