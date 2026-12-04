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
    if(receipt.pairing!=="same-task-ab-ba-v1"||!Array.isArray(receipt.pairs)||receipt.pairs.length!==12||
        receipt.pairs.some((p,i)=>{
            const pass=i%2,group=Math.floor(i/2)%3+1,phase=i<6?"cold":"warm";
            return p?.phase!==phase||p.group!==group||p.pass!==pass||!Array.isArray(p.order)||
                p.order.join(",")!==((group+pass)%2?"head,base":"base,head");
        }))return false;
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
function section(data){
    const rows=["## Benchmarks",""];
    if(!data)return rows.concat("No candidate measurement is available for this revision.").join("\n");
    const {receipt:r,url}=data;
    const root=url+r.head+"/";
    const image=(phase,kind,label)=>`  <img width="49%" alt="${phase} ${label}" src="${root}${phase}-${kind}.svg">`;
    rows.push(marker+JSON.stringify(data)+" -->","",
        '<p align="center"><strong>Cold resolution (left) · Warm resolution (right)</strong><br>Paired in the same task, with both execution orders per cell.</p>');
    for(const [kind,label] of [["base","Baseline"],["head","Candidate"],["diff","Relative change"],["bars","Comparison"]]){
        rows.push("",'<p align="center">',image("cold",kind,label),image("warm",kind,label),"</p>");
    }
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
