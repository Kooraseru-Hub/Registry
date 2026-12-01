// Read-only rehearsal data. Never use these values for external publication.
"use strict";
const fs=require("node:fs"),path=require("node:path");
const measurement={started:"2026-12-01 07:50:38 UTC",runtime:"Roblox Open Cloud",version:"6",commit:"b500f00e08b975e41a0de374a69f32ade213db74",benchmarkUniverseId:"10780160114",benchmarkPlaceId:"102080357844149"};
const identities={assetId:"83203149398671",demo:{universeId:"10271273607",placeId:"99546278028545"},benchmark:{universeId:"10780160114",placeId:"102080357844149"},destination:{topicId:4313867,postId:13824744}};
const names=["banner","sponsor","stars","forks","documentation","contribute","license","download","creatorstore","require-cold-matrix","require-warm-matrix","registry-cold-matrix","registry-warm-matrix"];
function fixture(directory="build/state"){
 if(fs.existsSync(directory)||fs.existsSync(directory+".head"))throw Error("State already exists");
 fs.mkdirSync(directory,{recursive:true});
 const records={"roblox/assets/registry.json":{schemaVersion:1,assetId:identities.assetId},"roblox/testing.json":{schemaVersion:1,...identities.demo},"roblox/benchmark.json":{schemaVersion:1,...identities.benchmark},"benchmarks/latest.json":measurement,"devforum/main.json":{schemaVersion:1,destination:identities.destination,uploads:Object.fromEntries(names.map((n,i)=>[n,"upload://Fixture"+i+".png"])),measurement,benchmarkRevision:measurement.commit}};
 for(const [name,value] of Object.entries(records)){const file=path.join(directory,name);fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(value,null,2)+"\n",{flag:"wx"});}
 fs.writeFileSync(directory+".fixture","read-only rehearsal\n",{flag:"wx"});
}
module.exports={fixture};
if(require.main===module)fixture();
