"use strict";
const fs=require("node:fs");
const path=require("node:path");
const ROOT=path.resolve(__dirname,"../../../..");
const {filesystem,model,experience,base}=require("../../governance/state/roblox-config.cjs");
const Ajv=require(path.join(ROOT,"dependencies/managed/npm/node_modules/ajv/dist/2020")).default;
const contracts=[
  ["config/publishing/devforum",()=>"devforum"],
  ["config/publishing/roblox",()=>"roblox"]
];
function validate(root=ROOT) {
  const ajv=new Ajv({strict:true,strictRequired:false,allErrors:true});
  const compiled=new Map();
  function inside(relative) {
    const resolved=fs.realpathSync(path.resolve(root,relative));
    if(!resolved.startsWith(fs.realpathSync(root)+path.sep))throw Error("Path outside repository: "+relative);
    return resolved;
  }
  const io=filesystem(root);
  function checkDocument(file,kind){
    const value=JSON.parse(fs.readFileSync(inside(file),"utf8"));
    const schemaPath="schemas/publishing/"+kind+".schema.json";
    const schemaRef=path.relative(path.dirname(file),schemaPath).split(path.sep).join("/");
    if(value.$schema!==schemaRef)throw Error(file+": expected $schema "+schemaRef);
    if(!compiled.has(kind))compiled.set(kind,ajv.compile(JSON.parse(fs.readFileSync(inside(schemaPath),"utf8"))));
    const check=compiled.get(kind);
    if(!check(value))throw Error(file+": "+ajv.errorsText(check.errors,{separator:"; "}));
  }
  for(const [folder,kind,read,allowed] of [
    ["experiences","roblox-experience-settings",experience,["settings.json","name.txt","description.txt"]],
    ["assets","roblox-asset-settings",model,["settings.json","name.txt","description.txt","social-links.json","icon.json","previews.json"]]
  ]){
    const directory=base+"/"+folder;
    if(!io.exists(directory))continue;
    for(const name of io.list(directory)){
      if(!/^[a-z][a-z0-9_-]*$/.test(name))throw Error("Invalid resource directory: "+name);
      const dir=directory+"/"+name;
      if(io.list(dir).some(file=>!allowed.includes(file)))throw Error("Unknown resource file in "+dir);
      checkDocument(dir+"/settings.json",kind);
      const value=read(io,name);
      if(folder==="assets"){
        if(!compiled.has("roblox"))compiled.set("roblox",ajv.compile(JSON.parse(fs.readFileSync(inside("schemas/publishing/roblox.schema.json"),"utf8"))));
        const check=compiled.get("roblox");
        if(!check(value))throw Error(dir+": "+ajv.errorsText(check.errors,{separator:"; "}));
        if(value.enabled)inside(value.source);
      }
    }
  }
  for(const [directory,contract] of contracts) {
    const dir=path.join(root,directory);
    if(!fs.existsSync(dir))continue;
    for(const name of fs.readdirSync(dir).filter(n=>n.endsWith(".json")).sort()){
      if(!/^[a-z][a-z0-9_-]*\.json$/.test(name))throw Error("Invalid configuration filename: "+name);
      const file=directory+"/"+name,kind=contract(name),schemaPath="schemas/publishing/"+kind+".schema.json";
      const config=JSON.parse(fs.readFileSync(inside(file),"utf8"));
      const schemaRef=path.relative(path.dirname(file),schemaPath).split(path.sep).join("/");
      if(config.$schema!==schemaRef)throw Error(file+": expected $schema "+schemaRef);
      if(!compiled.has(kind))compiled.set(kind,ajv.compile(JSON.parse(fs.readFileSync(inside(schemaPath),"utf8"))));
      const check=compiled.get(kind);
      if(!check(config))throw Error(file+": "+ajv.errorsText(check.errors,{separator:"; "}));
      if(kind==="devforum"){
        if(!fs.statSync(inside(config.content+"/topic.md")).isFile())throw Error(file+": missing topic.md");
       } else if(kind==="roblox" && config.enabled) {
        inside(config.source);
       }
    }
  }
}
if(require.main===module){try{validate();console.log("Publication configuration validated");}catch(error){console.error(error.message);process.exitCode=1;}}
module.exports={validate};
