"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {execFileSync}=require("node:child_process"),{changed}=require("./model-changed.cjs");
test("adoption and metadata changes do not create model revisions; source and model identity changes do",t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),"model-plan-"));t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
 git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
 const config=path.join(cwd,"config/publishing/roblox/registry.json");fs.mkdirSync(path.dirname(config),{recursive:true});fs.mkdirSync(path.join(cwd,"source"));
 const write=(data)=>fs.writeFileSync(config,JSON.stringify(data));
 const commit=()=>{git("add",".");git("commit","-qm","fixture");return git("rev-parse","HEAD");};
 const model={type:"Model",name:"Example",source:"source/Example.luau"};
 fs.writeFileSync(path.join(cwd,model.source),"return 1");
 write({...model,assetId:"42",metadata:{description:"old"}});const a=commit();
 write({...model,metadata:{description:"new"}});const b=commit();
 assert.equal(changed(a,b,{cwd}),false);
 write({...model,name:"Renamed"});const c=commit();assert.equal(changed(b,c,{cwd}),true);
 fs.writeFileSync(path.join(cwd,model.source),"return 2");const d=commit();assert.equal(changed(c,d,{cwd}),true);
 assert.throws(()=>changed("invalid",d,{cwd}));
});

test("directory migration and description edits do not upload a new revision",t=>{
 const cwd=fs.mkdtempSync(path.join(os.tmpdir(),"model-layout-"));t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
 const git=(...args)=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]}).trim();
 git("init","-q");git("config","user.name","Fixture");git("config","user.email","fixture@example.invalid");
 const dir=path.join(cwd,"config/publishing/roblox"),asset=path.join(dir,"assets/registry");fs.mkdirSync(asset,{recursive:true});
 const write=(file,data)=>fs.writeFileSync(file,data);
 const commit=()=>{git("add",".");git("commit","-qm","fixture");return git("rev-parse","HEAD");};
 const model={type:"Model",name:"Registry",source:"source/Registry.luau"};
 write(path.join(dir,"registry.json"),JSON.stringify(model));const a=commit();
 fs.unlinkSync(path.join(dir,"registry.json"));const {name,...settings}=model;
 write(path.join(asset,"settings.json"),JSON.stringify(settings));write(path.join(asset,"name.txt"),name+"\n");write(path.join(asset,"description.txt"),"old\n");const b=commit();
 assert.equal(changed(a,b,{cwd}),false);
 write(path.join(asset,"description.txt"),"new\n");const c=commit();assert.equal(changed(b,c,{cwd}),false);
 write(path.join(asset,"name.txt"),"Changed\n");const d=commit();assert.equal(changed(c,d,{cwd}),true);
});
