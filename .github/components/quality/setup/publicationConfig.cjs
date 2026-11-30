"use strict";
const fs=require("node:fs");
const path=require("node:path");
const ROOT=path.resolve(__dirname,"../../../..");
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
