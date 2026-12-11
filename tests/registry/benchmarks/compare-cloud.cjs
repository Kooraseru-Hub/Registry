"use strict";
const fs=require("node:fs"),path=require("node:path"),{execFileSync}=require("node:child_process");
const {render}=require("./compare.cjs");
const SHA=/^[a-f0-9]{40}$/;
const git=(...args)=>execFileSync("git",args,{encoding:"utf8",maxBuffer:8*1024*1024});
function model(base,head,encode){
    if(!SHA.test(base)||!SHA.test(head)||base===head)throw Error("Invalid source pair");
    const matrix=fs.readFileSync(path.join(__dirname,"Matrix.luau"),"utf8");
    const original='require("@game/ReplicatedStorage/Registry")';
    if(matrix.split(original).length!==2)throw Error("Matrix import no longer matches binary fixture");
    const module=(name,source)=>({name,source,children:new Map()});
    const fixture=(name,revision)=>({name,children:new Map([
        ["Registry",module("Registry",git("show",revision+":source/Registry.luau"))],
        ["Matrix",module("Matrix",matrix.replace(original,"require(script.Parent.Registry)"))],
        ["Work",module("Work",fs.readFileSync(path.join(__dirname,"Work.luau"),"utf8"))],
    ])});
    return encode({name:"RegistryBenchmark",children:new Map([["base",fixture("base",base)],["head",fixture("head",head)]])});
}
function ordering(group,pass){
    return (group+pass)%2 ? ["head","base"] : ["base","head"];
}
function workload(phase,group,pass){
    const sides=ordering(group,pass),first=pass*2+1,last=first+1;
    return [
        'local input = (...)',
        'local roots = game:GetService("SerializationService"):DeserializeInstancesAsync(input.BinaryInput)',
        'assert(#roots == 1 and roots[1].Name == "RegistryBenchmark")',
        'local root = roots[1]',
        'local storage = game:GetService("ServerStorage")',
        'print("REGISTRY_ENGINE " .. version())',
        'local measured = {}',
        'for _, side in {"'+sides.join('", "')+'"} do',
        '  local fixture = root:FindFirstChild(side)',
        '  assert(fixture and fixture:IsA("Folder"))',
        '  fixture.Parent = storage',
        '  assert(require(fixture.Matrix).Run('+(phase==="cold")+', '+group+', '+group+', '+first+', '+last+', side))',
        '  measured[#measured + 1] = side',
        '  fixture:Destroy()',
        'end',
        'print("REGISTRY_PAIR_ORDER " .. table.concat(measured, ","))',
        'root:Destroy()',
    ].join("\n");
}
function parsePair(lines,phase,group,pass){
    const expected=ordering(group,pass),first=pass*2+1,last=first+1;
    const records={base:[],head:[]},seen=new Set(),finished=new Set();
    const engines=lines.filter(line=>/^REGISTRY_ENGINE [\w.-]{1,100}$/.test(line));
    const orders=lines.filter(line=>line.startsWith("REGISTRY_PAIR_ORDER "));
    if(orders.length!==1||orders[0]!=="REGISTRY_PAIR_ORDER "+expected.join(","))throw Error("Wrong side or order in paired registry trial");
    for(const line of lines){
        if(!line.startsWith("PAIR "))continue;
        const [,side,body]=/^PAIR (base|head) (.+)$/.exec(line)||[];
        if(!side)throw Error("Invalid paired record prefix");
        if(body==="REGISTRY_GRID COMPLETE "+phase){
            if(finished.has(side))throw Error("Duplicate paired completion");
            finished.add(side);continue;
        }
        const [,kind,col,row,calls,trial,direct,registry]=/^REGISTRY_GRID (cold|warm) (\d+) (\d+) (\d+) (\d+) (\d+\.\d+) (\d+\.\d+)$/.exec(body)||[];
        const column=Number(col), sample=Number(trial), identity=[side,col,row,trial].join("/");
        if(kind!==phase||column<(group-1)*10+1||column>group*10||Number(row)<1||Number(row)>30||sample<first||sample>last
            || !(Number(calls)>0)||!(Number(direct)>0)||!(Number(registry)>0)||seen.has(identity))
            throw Error("Unexpected or duplicate paired matrix entry");
        seen.add(identity);records[side].push(body);
    }
    if(engines.length!==1||finished.size!==2||records.base.length!==600||records.head.length!==600)throw Error("Incomplete paired matrix group");
    return {engine:engines[0].slice("REGISTRY_ENGINE ".length),records,order:expected};
}
async function measure(){
    const env=process.env,{BENCHMARK_BASE:base,BENCHMARK_HEAD:head}=env;
    if(!SHA.test(base)||!SHA.test(head)||base!==env.GITHUB_SHA||env.GITHUB_EVENT_NAME!=="workflow_dispatch")throw Error("Benchmark must use explicitly reviewed revisions");
    const shared=path.resolve("dependencies/managed/packages/ci-packages");
    const {openBinary}=require(path.join(shared,"benchmark/binary.cjs"));
    const {encode}=require(path.join(shared,"roblox/model.cjs"));
    const {destination}=require("../../../config/benchmarks.json");
    const session=await openBinary({destination,version:"1",maxTasks:12,timeoutMs:54*60000});
    const bytes=model(base,head,encode),logs={base:[],head:[]};
    const engines=new Set(), pairs=[];
    const started=new Date().toISOString();
    for(const phase of ["cold","warm"])for(let group=1;group<=3;group++)for(let pass=0;pass<2;pass++){
        console.log("Registry paired binary comparison: "+phase+" group "+group+" pass "+(pass+1));
        const result=parsePair(await session.runTask(bytes,workload(phase,group,pass)),phase,group,pass);
        engines.add(result.engine);
        if(engines.size!==1)throw Error("Roblox engine version changed across paired measurements");
        pairs.push({phase,group,pass,order:result.order});
        for(const side of ["base","head"])logs[side].push(...result.records[side]);
    }
    const output="build/pr-benchmark";
    fs.mkdirSync(output,{recursive:true});
    for(const side of ["base","head"])fs.writeFileSync(path.join(output,side+".log"),logs[side].join("\n")+"\n");
    fs.writeFileSync(path.join(output,"execution.json"),JSON.stringify({base,head,engine:[...engines][0],started,version:"1",pairing:"same-task-ab-ba-v1",pairs,tasks:session.statistics().tasks})+"\n");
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
module.exports={model,ordering,workload,parsePair};
