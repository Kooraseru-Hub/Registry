"use strict";
const SHA=/^[a-f0-9]{40}$/;
const marker="<!-- registry-benchmark:v1 ";
const groups={cold:["Arithmetic","Table","Mixed"],warm:["Sequential","Shuffled","Hot subset"]};
const positive=n=>typeof n==="number"&&Number.isFinite(n)&&n>0;
function valid(receipt,{repository,pr,head,base}){
    if(!receipt||receipt.schema!==1||receipt.repository!==repository||String(receipt.pr)!==String(pr)||
        receipt.head!==head||receipt.base!==base||!SHA.test(head||"")||!SHA.test(base||"")||
        typeof receipt.run!=="string"||!/^\d+$/.test(receipt.run)||receipt.tasks!==12||receipt.version!=="1"||
        typeof receipt.engine!=="string"||!/^[-\w.]{1,100}$/.test(receipt.engine))return false;
    return Object.entries(groups).every(([phase,names])=>{
        const p=receipt.phases?.[phase];
        return p&&[p.baseline,p.candidate,p.ratio].every(positive)&&
            Array.isArray(p.groups)&&p.groups.length===3&&p.groups.every((g,i)=>g.name===names[i]&&[g.baseline,g.candidate,g.ratio].every(positive));
    });
}
function address(value,context){
    if(typeof value!=="string"||!/^https:\/\/r[1-9]\d*-bench-pr-[1-9]\d*\.[a-z0-9-]+\.pages\.dev\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+\/$/.test(value))return false;
    const url=new URL(value);
    return url.pathname==="/"+context.repository+"/"&&url.hostname.split(".")[0].endsWith("-bench-pr-"+context.pr)&&
        (!context.repositoryId||url.hostname.startsWith("r"+context.repositoryId+"-"));
}
function fromComment(body,context){
    const line=body?.split("\n").find(l=>l.startsWith(marker)&&l.endsWith(" -->"));
    if(!line||line.length>16000)return null;
    try{
        const data=JSON.parse(line.slice(marker.length,-4));
        return address(data.url,context)&&valid(data.receipt,context)?data:null;
    }catch{return null;}
}
async function discover(preview,context,request=fetch){
    if(typeof preview!=="string")return null;
    const url=preview.replace(/^(https:\/\/r[1-9]\d*)-pr-([1-9]\d*\.)/,"$1-bench-pr-$2");
    if(url===preview||!address(url,context))return null;
    try{
        const response=await request(url+"manifest.json",{redirect:"error",credentials:"omit",signal:AbortSignal.timeout(4000)});
        if(!response.ok)return null;
        const data=await response.text();
        if(data.length>16000)return null;
        const receipt=JSON.parse(data);
        return valid(receipt,context)?{url,receipt}:null;
    }catch{return null;}
}
function section(data,theme,badge){
    const rows=["## Benchmarks",""];
    if(!data)return rows.concat("No candidate measurement is available for this revision.").join("\n");
    const {receipt:r,url}=data;
    const root=url+r.head+"/";
    const run="https://github.com/"+r.repository+"/actions/runs/"+r.run;
    const pct=n=>((n-1)*100>=0?"+":"")+((n-1)*100).toFixed(2)+"%";
    const num=n=>Number(n.toPrecision(4)).toString();
    rows.push(marker+JSON.stringify(data)+" -->",
        '<div align="center">',badge(theme,"benchmarks","compared","workflow.3","lu:ChartColumn",run),
        badge(theme,"raw measurements","the data","workflow.2","lu:Package",run+"#artifacts"),
        badge(theme,"execution","what happened","workflow.1","githubactions",run),'</div>',"",
        "<details open>","<summary>Performance matrix</summary>","");
    for(const [phase,title] of [["cold","Cold resolution"],["warm","Warm resolution"]]){
        rows.push("#### "+title,"","| Baseline | Candidate |","| :---: | :---: |",
            "| ![Baseline]("+root+phase+"-base.svg) | ![Candidate]("+root+phase+"-head.svg) |","",
            "![Relative change]("+root+phase+"-diff.svg)","");
    }
    rows.push("</details>","","<details open>","<summary>Performance comparison</summary>","",
        "![Cold resolution comparison]("+root+"cold-bars.svg)","","![Warm resolution comparison]("+root+"warm-bars.svg)","",
        "| Measurement | Baseline | Candidate | Change |","| :--- | ---: | ---: | ---: |");
    for(const [phase,unit,title] of [["cold","µs","Cold resolution"],["warm","ns","Warm resolution"]]){
        const p=r.phases[phase];
        rows.push("| "+title+" | "+num(p.baseline)+" "+unit+" | "+num(p.candidate)+" "+unit+" | "+pct(p.ratio)+" |");
    }
    rows.push("","</details>","",
        "<sub>Baseline: "+r.base.slice(0,12)+"; candidate: "+r.head.slice(0,12)+". Same workload and Roblox engine version; independent execution sessions, alternating order. Lower is better. Absolute values are medians of cell medians; change is the median of matched-cell ratios, not the ratio of aggregate medians.</sub>");
    return rows.join("\n");
}
function replaceSection(body,content){
    const begin=body.indexOf("\n## Benchmarks\n");
    if(begin>=0){
        const end=body.indexOf("\n## ",begin+1);
        body=body.slice(0,begin)+(end<0?"":body.slice(end));
    }
    const index=body.indexOf("\n## Validation\n");
    if(index<0)throw Error("Existing PR summary has no validation section");
    return body.slice(0,index)+"\n"+content+"\n\n"+body.slice(index+1);
}
module.exports={valid,address,fromComment,discover,section,replaceSection};
