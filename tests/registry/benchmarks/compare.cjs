"use strict";
const fs=require("node:fs"),path=require("node:path");
const {color,median,text,svg,phases,readSamples,groupSamples,drawMatrix}=require("./plot-matrix.cjs");

function compare(base,head) {
    const result={};
    for(const [phase,config] of Object.entries(phases)){
        const baseline=[],candidate=[],ratios=[],counts=[];
        for(let row=1;row<=30;row++){
            const a=[],b=[],r=[],operations=new Set();
            for(let col=1;col<=30;col++){
                const key=phase+"/"+row+"/"+col, left=base.cells.get(key),right=head.cells.get(key);
                for(let trial=1;trial<=4;trial++){
                    const l=left.get(trial),h=right.get(trial);
                    if(l[0]!==h[0])throw Error("Different workload at "+key);
                    operations.add(l[0]);
                }
                const time=trials=>median([...trials.values()].map(([n,,seconds])=>seconds/n))*config.factor;
                const l=time(left),h=time(right);a.push(l);b.push(h);r.push(h/l);
            }
            if(operations.size!==1)throw Error("Inconsistent operation count");
            counts.push([...operations][0]);baseline.push(a);candidate.push(b);ratios.push(r);
        }
        const groups=config.groups.map((name,index)=>{
            const group=grid=>grid.flatMap(row=>row.slice(index*10,index*10+10));
            return {name,baseline:median(group(baseline)),candidate:median(group(candidate)),ratio:median(group(ratios))};
        });
        result[phase]={baseline,candidate,ratios,counts,groups,ratio:median(ratios.flat())};
    }
    return result;
}
function bars(config,groups) {
    const max=Math.max(...groups.flatMap(g=>[g.baseline,g.candidate]));
    let body=text(45,65,config.title,'font-size="36" font-weight="bold"')+
        text(45,95,"Median of cell medians · "+config.unit+"/op",'font-size="18"');
    for(const [i,name] of ["Baseline","Candidate"].entries()){
        const x=45+i*180;
        body+='<rect x="'+x+'" y="125" width="14" height="14" fill="'+color(i)+'"/>'+text(x+22,137,name);
    }
    for(const [i,g] of groups.entries()){
        const y=190+i*110;
        body+=text(45,y,g.name,'font-size="18" font-weight="bold"')+
            text(755,y,(100*(g.ratio-1)).toFixed(2)+"%",'text-anchor="end" font-size="16"');
        for(const [j,value] of [g.baseline,g.candidate].entries()){
            const top=y+15+j*29;
            body+='<rect x="45" y="'+top+'" width="'+(value/max*570)+'" height="21" rx="2" fill="'+color(j)+'"/>'+
                text(755,top+16,Number(value.toPrecision(4))+" "+config.unit,'text-anchor="end" font-size="15"');
        }
    }
    return svg(body,"0 0 800 535");
}
function render(baseLog,headLog,output) {
    const left=groupSamples(readSamples(baseLog)),right=groupSamples(readSamples(headLog));
    const comparison=compare(left,right);
    fs.mkdirSync(output,{recursive:true});
    const summary={};
    for(const [phase,config] of Object.entries(phases)){
        const {baseline,candidate,ratios,counts,groups,ratio}=comparison[phase];
        const all=[...baseline.flat(),...candidate.flat()];
        const lower=Math.log(Math.min(...all)),upper=Math.log(Math.max(...all));
        const extent=Math.max(Math.log(1.01),...ratios.flat().map(r=>Math.abs(Math.log(r))));
        const files={
            base:drawMatrix(config,"Registry:Get · Baseline",baseline,counts,lower,upper),
            head:drawMatrix(config,"Registry:Get · Candidate",candidate,counts,lower,upper),
            diff:drawMatrix(config,"Registry:Get · Relative change",ratios,counts,-extent,extent,true),
            bars:bars(config,groups),
        };
        for(const [name,image] of Object.entries(files))fs.writeFileSync(path.join(output,phase+"-"+name+".svg"),image);
        summary[phase]={groups,ratio,baseline:median(baseline.flat()),candidate:median(candidate.flat())};
    }
    const header="phase,row,column,workload,level,trial,operations,require_seconds,registry_seconds";
    for(const [name,data] of [["base",left],["head",right]])fs.writeFileSync(path.join(output,name+".csv"),[header,...data.rows.map(row=>row.join(","))].join("\n")+"\n");
    return summary;
}
module.exports={compare,render};
