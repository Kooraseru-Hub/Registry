"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {validate}=require("./publicationConfig.cjs");
const root=path.resolve(__dirname,"../../../..");
function fixture(t){
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),"publication-schema-"));
 t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
 fs.cpSync(path.join(root,"schemas/publishing"),path.join(dir,"schemas/publishing"),{recursive:true});
 fs.mkdirSync(path.join(dir,"config/publishing/roblox"),{recursive:true});
 fs.mkdirSync(path.join(dir,"config/publishing/devforum"),{recursive:true});
 fs.mkdirSync(path.join(dir,"content/devforum/main"),{recursive:true});
 fs.writeFileSync(path.join(dir,"content/devforum/main/topic.md"),"Topic");
 fs.mkdirSync(path.join(dir,"source"),{recursive:true});
 fs.writeFileSync(path.join(dir,"source/Example.luau"),"return {}");
 return {dir,write(kind,id,data){fs.writeFileSync(path.join(dir,"config/publishing",kind,id+".json"),JSON.stringify(data));}};
}
const roblox={$schema:"../../../schemas/publishing/roblox.schema.json",enabled:true,mode:"rehearse",type:"Model",name:"Example",source:"source/Example.luau"};
const devforum={$schema:"../../../schemas/publishing/devforum.schema.json",enabled:false,content:"content/devforum/main"};
test("valid local targets do not require a remote resource",t=>{const f=fixture(t);f.write("roblox","example",roblox);f.write("devforum","main",devforum);assert.doesNotThrow(()=>validate(f.dir));});
test("reject runtime identity and storage settings in authored config",t=>{const f=fixture(t);f.write("roblox","example",{...roblox,mode:"publish"});assert.doesNotThrow(()=>validate(f.dir));f.write("roblox","example",{...roblox,assetId:"123"});assert.throws(()=>validate(f.dir),/additional properties/);f.write("roblox","example",roblox);f.write("devforum","main",{...devforum,destination:{topicId:42,postId:7}});assert.throws(()=>validate(f.dir),/additional properties/);f.write("devforum","main",{...devforum,delivery:{receiptBranch:"main"}});assert.throws(()=>validate(f.dir),/additional properties/);});
test("actual repository configurations satisfy their contracts",()=>assert.doesNotThrow(()=>validate()));

test("resource directories validate text fields and reject runtime identity",t=>{
 const f=fixture(t),base=path.join(f.dir,"config/publishing/roblox");
 const asset=path.join(base,"assets/example"),exp=path.join(base,"experiences/testing");
 fs.mkdirSync(asset,{recursive:true});fs.mkdirSync(exp,{recursive:true});
 const write=(dir,file,data)=>fs.writeFileSync(path.join(dir,file),typeof data==="string"?data:JSON.stringify(data));
 const settings={$schema:"../../../../../schemas/publishing/roblox-asset-settings.schema.json",enabled:true,mode:"publish",type:"Model",source:"source/Example.luau",tryExperience:"testing"};
 write(asset,"settings.json",settings);write(asset,"name.txt","Example\n");write(asset,"description.txt","Model description\n");
 write(exp,"settings.json",{$schema:"../../../../../schemas/publishing/roblox-experience-settings.schema.json",visibility:"public"});
 write(exp,"name.txt","Demo\n");write(exp,"description.txt","Example\n\nDescription\n");assert.doesNotThrow(()=>validate(f.dir));
 write(exp,"name.txt","x".repeat(51));assert.throws(()=>validate(f.dir),/Invalid experience name/);
 write(exp,"name.txt","Demo");write(asset,"settings.json",{...settings,assetId:"123"});assert.throws(()=>validate(f.dir),/additional properties/);
});
