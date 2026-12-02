"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const {render}=require("./compare.cjs");
const SHA=/^[a-f0-9]{40}$/;
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:8*1024*1024});
function model(revision,encode){
    if(!SHA.test(revision))throw Error("Invalid source revision");
    const matrix=fs.readFileSync(path.join(__dirname,"Matrix.luau"),"utf8");
    const original='require("@game/ReplicatedStorage/Registry")';
    if(matrix.split(original).length!==2)throw Error("Matrix import no longer matches binary fixture");
    const module=(name,source)=>({name,source,children:new Map()});
    return encode({name:"RegistryBenchmark",children:new Map([
        ["Registry",module("Registry",git("show",revision+":source/Registry.luau"))],
        ["Matrix",module("Matrix",matrix.replace(original,"require(script.Parent.Registry)"))],
        ["Work",module("Work",fs.readFileSync(path.join(__dirname,"Work.luau"),"utf8"))],
    ])});
}
async function measure(){
    const env=process.env,{BENCHMARK_BASE:base,BENCHMARK_HEAD:head}=env;
    if(!SHA.test(base)||!SHA.test(head)||base!==env.GITHUB_SHA||env.GITHUB_EVENT_NAME!=="workflow_dispatch")throw Error("Benchmark must use explicitly reviewed revisions");
    const shared=path.resolve("build/ci-packages/packages");
    const {openBinary}=require(path.join(shared,"benchmark/binary.cjs"));
    const {encode}=require(path.join(shared,"roblox/model.cjs"));
    const {destination}=require("../../../config/benchmarks.json");
    const session=await openBinary({destination,version:"1",maxTasks:12,timeoutMs:54*60000});
    const models={base:model(base,encode),head:model(head,encode)},logs={base:[],head:[]};
    const engines=new Set();
    const started=new Date().toISOString();
    for(const [index,phase] of ["cold","warm"].entries())for(let group=1;group<=3;group++){
        const order=(index*3+group)%2?["base","head"]:["head","base"];
        for(const side of order){
            const script=[
                'local input = (...)',
                'local roots = game:GetService("SerializationService"):DeserializeInstancesAsync(input.BinaryInput)',
                'assert(#roots == 1 and roots[1].Name == "RegistryBenchmark")',
                'local root = roots[1]',
                'root.Parent = game:GetService("ServerStorage")',
                'print("REGISTRY_ENGINE " .. version())',
                'assert(require(root.Matrix).Run('+(phase==="cold")+', '+group+', '+group+'))',
            ].join("\n");
            console.log("Registry binary comparison: "+phase+" group "+group+" "+side);
            const lines=await session.runTask(models[side],script);
            const records=lines.filter(line=>/^REGISTRY_GRID (cold|warm) \d/.test(line));
            const engine=lines.filter(line=>/^REGISTRY_ENGINE [\w.-]{1,100}$/.test(line));
            if(records.length!==1200||engine.length!==1||lines.filter(line=>line==="REGISTRY_GRID COMPLETE "+phase).length!==1)throw Error("Incomplete "+phase+" group "+group+" "+side);
            for(const line of records){
                const [,p,col]=line.split(" ");
                const column=Number(col);
                if(p!==phase||column<(group-1)*10+1||column>group*10)throw Error("Unexpected matrix group");
            }
            engines.add(engine[0].slice("REGISTRY_ENGINE ".length));
            logs[side].push(...records);
        }
    }
    if(engines.size!==1)throw Error("Roblox engine version changed across measurements");
    const output="build/pr-benchmark";
    fs.mkdirSync(output,{recursive:true});
    for(const side of ["base","head"])fs.writeFileSync(path.join(output,side+".log"),logs[side].join("\n")+"\n");
    fs.writeFileSync(path.join(output,"execution.json"),JSON.stringify({base,head,engine:[...engines][0],started,version:"1",tasks:session.statistics().tasks})+"\n");
}
function report(){
    const output="build/pr-benchmark";
    const execution=JSON.parse(fs.readFileSync(path.join(output,"execution.json"),"utf8"));
    const phases=render(path.join(output,"base.log"),path.join(output,"head.log"),output);
    const receipt={schema:1,repository:process.env.GITHUB_REPOSITORY,pr:Number(process.env.BENCHMARK_PR),
        run:process.env.GITHUB_RUN_ID,...execution,phases};
    fs.writeFileSync(path.join(output,"manifest.json"),JSON.stringify(receipt,null,2)+"\n");
}
if(require.main===module){
    Promise.resolve().then(()=>process.argv[2]==="render"?report():measure()).catch(e=>{console.error(e.message);process.exitCode=1;});
}
module.exports={model};
