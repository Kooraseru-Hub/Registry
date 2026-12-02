"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),os=require("node:os"),path=require("node:path");
const {groupSamples}=require("./plot-matrix.cjs"),{compare,render}=require("./compare.cjs");
function samples(scale=1){
    const rows=[];
    for(const phase of ["cold","warm"])for(let row=1;row<=30;row++)for(let column=1;column<=30;column++)for(let trial=1;trial<=4;trial++)
        rows.push([phase,column,row,row*16,trial,0.0001,0.0002*scale]);
    return rows;
}
test("matched cells, shared grids, bars and raw CSV use the same samples",()=>{
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),"registry-compare-"));
    try{
        for(const [file,scale] of [["base.log",1],["head.log",0.8]])fs.writeFileSync(path.join(dir,file),samples(scale).map(x=>"REGISTRY_GRID "+x.join(" ")).join("\n"));
        const summary=render(path.join(dir,"base.log"),path.join(dir,"head.log"),dir);
        assert.ok(Math.abs(summary.cold.ratio-0.8)<1e-10);
        assert.ok(Math.abs(summary.warm.groups[2].ratio-0.8)<1e-10);
        for(const phase of ["cold","warm"])for(const type of ["base","head","diff","bars"])assert.match(fs.readFileSync(path.join(dir,phase+"-"+type+".svg"),"utf8"),/<svg/);
        assert.equal(fs.readFileSync(path.join(dir,"base.csv"),"utf8").trim().split("\n").length,7201);
    }finally{fs.rmSync(dir,{recursive:true,force:true});}
});
test("incomplete or incomparable measurements are rejected",()=>{
    const base=groupSamples(samples()),candidate=samples();
    candidate[0][3]++;
    assert.throws(()=>compare(base,groupSamples(candidate)),/Different workload/);
    assert.throws(()=>groupSamples(samples().slice(1)),/Incomplete matrix/);
});
