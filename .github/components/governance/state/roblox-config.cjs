"use strict";
const fs=require("node:fs"),path=require("node:path");
const base="config/publishing/roblox";
const identifier=value=>typeof value==="string"&&/^[a-z][a-z0-9_-]*$/.test(value);
function filesystem(root){
 const real=fs.realpathSync(root);
 const locate=relative=>{
  const file=fs.realpathSync(path.resolve(root,relative));
  if(!file.startsWith(real+path.sep))throw Error("Configuration escapes repository");
  return file;
 };
 return {read:relative=>fs.readFileSync(locate(relative),"utf8"),exists:relative=>fs.existsSync(path.join(root,relative)),list:relative=>fs.readdirSync(locate(relative))};
}
const readJson=(io,file)=>JSON.parse(io.read(file));
function text(io,file){return io.read(file).replace(/\r\n/g,"\n").replace(/\n$/,"");}
function checkKeys(value,keys){
 if(!value||typeof value!=="object"||Array.isArray(value)||Object.keys(value).some(k=>!keys.includes(k)))throw Error("Unexpected Roblox settings fields");
}
function experience(io,name){
 if(!identifier(name))throw Error("Invalid experience reference");
 const dir=base+"/experiences/"+name;
 const settings=readJson(io,dir+"/settings.json");
 checkKeys(settings,["$schema","visibility"]);
 if(settings.visibility!=="public")throw Error("Expected explicit public visibility");
 const title=text(io,dir+"/name.txt"),description=text(io,dir+"/description.txt");
 if(!title.trim()||title.length>50||description.length>1000)throw Error("Invalid experience name or description");
 return {mode:"custom",place:name,visibility:settings.visibility,name:title,description};
}
function model(io,name){
 if(!identifier(name))throw Error("Invalid asset name");
 const dir=base+"/assets/"+name;
 const settings=readJson(io,dir+"/settings.json");
 checkKeys(settings,["$schema","enabled","mode","type","source","tryExperience"]);
 const {$schema,tryExperience,...rest}=settings;
 const title=text(io,dir+"/name.txt");
 if(!title.trim())throw Error("Empty model name");
 const metadata={description:text(io,dir+"/description.txt")};
 for(const [file,key] of [["social-links.json","socialLinks"],["icon.json","icon"],["previews.json","previews"]]){
  if(io.exists(dir+"/"+file))metadata[key]=readJson(io,dir+"/"+file);
 }
 return {...rest,name:title,metadata,...(tryExperience===undefined?{}:{tryExperience:experience(io,tryExperience)})};
}
module.exports={filesystem,model,experience,base};
