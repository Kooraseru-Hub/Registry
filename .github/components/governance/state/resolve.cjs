"use strict";
const fs=require("node:fs"), path=require("node:path");
const {execFileSync}=require("node:child_process");
const root=path.resolve(__dirname,"../../../..");
const {filesystem,model:readModel}=require("./roblox-config.cjs");
const read=file=>JSON.parse(fs.readFileSync(file,"utf8"));
const write=(file,data)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(data,null,2)+"\n",{flag:"wx"});};
const id=value=>typeof value==="string"&&/^[1-9]\d{0,19}$/.test(value)&&BigInt(value)<=BigInt(Number.MAX_SAFE_INTEGER);
const forumId=value=>Number.isSafeInteger(value)&&value>0;
function resolve({directory=path.join(root,"build/state"), configRoot=root, output=path.join(root,"build/resolved"), legacy}={}) {
  const files={asset:"roblox/assets/registry.json",testing:"roblox/testing.json",forum:"devforum/main.json",measurement:"benchmarks/latest.json"};
  const file=k=>path.join(directory,files[k]);
  let adopted=false;
  if(fs.readdirSync(directory).length===0) {
    if(!legacy)throw Error("Missing state; explicit adoption required");
    // Migration 001: only a complete pre-migration published tree may be adopted.
    const forum=legacy.read("content/readme/devforum.json");
    const measurement=legacy.read("benchmarks/measurement.json");
    const {render,charts,...record}=forum;
    write(file("asset"),{schemaVersion:1,assetId:"83203149398671"});
    write(file("testing"),{schemaVersion:1,universeId:"10271273607",placeId:"99546278028545"});
    write(file("forum"),{...record,schemaVersion:1});
    write(file("measurement"),measurement);
    for(const name of legacy.receipts()) {
      if(!/^[a-f0-9]{64}\.json$/.test(name))throw Error("Invalid legacy receipt filename");
      write(path.join(directory,"devforum/releases",name),legacy.read("content/readme/devforum-receipts/"+name));
    }
    adopted=true;
  }
  const asset=read(file("asset")), testing=read(file("testing")), forum=read(file("forum")), measurement=read(file("measurement"));
  if(asset.schemaVersion!==1||testing.schemaVersion!==1||forum.schemaVersion!==1||
     ![asset.assetId,testing.universeId,testing.placeId].every(id)||
     !forumId(forum.destination?.topicId)||!forumId(forum.destination?.postId)||
     !forum.uploads||typeof forum.uploads!=="object"||!Object.values(forum.uploads).every(v=>typeof v==="string"&&/^upload:\/\/[A-Za-z0-9]+\.png$/.test(v))||
     !/^[a-f0-9]{40}$/.test(measurement.commit||"")||!["started","version","runtime"].every(k=>typeof measurement[k]==="string"))throw Error("Invalid repository state");
  const model=readModel(filesystem(configRoot),"registry");
  const topic=read(path.join(configRoot,"config/publishing/devforum/main.json"));
  if(Object.hasOwn(model,"assetId")||["destination","delivery","adopt"].some(k=>Object.hasOwn(topic,k)))throw Error("Runtime state must not be authored in config");
  const {tryExperience,...authoredModel}=model;
  if(tryExperience && (tryExperience.mode!=="custom"||tryExperience.place!=="testing"||tryExperience.visibility!=="public"))throw Error("Unknown experience policy or reference");
  if(tryExperience)write(path.join(output,"roblox/experience.json"),{universeId:testing.universeId,placeId:testing.placeId,visibility:tryExperience.visibility,...(tryExperience.name===undefined?{}:{name:tryExperience.name}),...(tryExperience.description===undefined?{}:{description:tryExperience.description})});
  write(path.join(output,"roblox/registry.json"),{...authoredModel,assetId:asset.assetId,...(tryExperience?{tryPlaceId:testing.placeId}:{})});
  write(path.join(output,"devforum/main.json"),{...topic,destination:forum.destination,delivery:{receiptBranch:"ci-state",receiptDirectory:"state/devforum/releases"}});
  return {adopted,testing};
}
function gitLegacy(ref,cwd=root) {
  if(!/^[a-f0-9]{40}$/.test(ref))throw Error("Invalid snapshot head");
  const git=args=>execFileSync("git",args,{cwd,encoding:"utf8",stdio:["ignore","pipe","pipe"]});
  return {read:name=>JSON.parse(git(["show",ref+":"+name])),receipts:()=>git(["ls-tree","--name-only",ref+":content/readme"]).split("\n").includes("devforum-receipts")?git(["ls-tree","--name-only",ref+":content/readme/devforum-receipts"]).trim().split("\n").filter(Boolean):[]};
}
if(require.main===module){
  try {
    const directory=path.join(root,"build/state");
    if(process.argv[2]==="testing"){
      const data=read(path.join(directory,"roblox/testing.json"));
      if(![data.universeId,data.placeId].every(id)||!process.env.GITHUB_OUTPUT)throw Error("Invalid test state or missing output");
      fs.appendFileSync(process.env.GITHUB_OUTPUT,"universeId="+data.universeId+"\nplaceId="+data.placeId+"\n");
    } else {
      const head=fs.readFileSync(directory+".head","utf8").trim();
      const {adopted}=resolve({directory,legacy:gitLegacy(head)});
      if(adopted)fs.writeFileSync(directory+".adoption",head+"\n",{flag:"wx"});
      const legacyRoot=execFileSync("git",["ls-tree","--name-only",head,"--",".ci-state"],{cwd:root,encoding:"utf8"}).trim();
      if(legacyRoot===".ci-state")fs.writeFileSync(directory+".rename",head+"\n",{flag:"wx"});
      console.log(adopted?"Rehearsed one-time state adoption":"Validated committed state");
    }
  }catch(error){console.error(error.message);process.exitCode=1;}
}
module.exports={resolve};
