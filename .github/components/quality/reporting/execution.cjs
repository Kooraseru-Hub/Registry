"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os"),{execFileSync}=require("node:child_process");
function esc(v){return String(v??"").replace(/—/g,"–").replace(/ · /g,", ").replace(/·/g,",").replace(/[&<>|"`\[\]\\*_]/g,c=>"&#"+c.charCodeAt(0)+";").replace(/[\r\n\t]+/g," ");}

function attr(v){return String(v??"").replace(/—/g,"–").replace(/ · /g,", ").replace(/·/g,",").replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";");}

function badge(style,label,detail,kind,icon,href){
 const segment=v=>String(v).replace(/_/g,"__").replace(/-/g,"--");
 const slug=[label,detail].filter(Boolean).map(segment).join("-");
 const gradient=style.gradients[kind]||style.gradients.info;
 const url="https://shieldcn.dev/badge/"+encodeURIComponent(slug)+".svg?variant="+encodeURIComponent(style.variant)+(icon?"&logo="+encodeURIComponent(icon):"")+(style.labelColor?"&labelColor="+encodeURIComponent(style.labelColor):"")+"&gradient="+encodeURIComponent(gradient.join(", "));
 const image='<img alt="'+attr([label,detail].filter(Boolean).join(": "))+'" src="'+attr(url)+'">';
 if(!href)return image;
 if(!/^https:\/\/(?:github\.com|create\.roblox\.com|devforum\.roblox\.com)(?:\/|$)/.test(href))throw Error("Unsafe report URL");
 return '<a href="'+attr(href)+'">'+image+'</a>';
}

function centered(content){return '<div align="center">\n  '+content+'\n</div>';}
function table(headers,rows){
 const cells=(tag,values)=>"  <tr>"+values.map((v,i)=>"<"+tag+' align="'+(tag==="td"&&(i===0||headers[i]==="Details")?"left":"center")+'">'+v+"</"+tag+">").join("")+"</tr>";
 return '<div align="center">\n<table align="center">\n<thead>\n'+cells("th",headers)+'\n</thead>\n<tbody>\n'+rows.map(row=>cells("td",row)).join("\n")+'\n</tbody>\n</table>\n</div>';
}
function actions(items){const content=items.filter(Boolean).join("\n  ");return content?"\n\n"+centered(content):"";}
function render(config,style,template,{repository,runId,sha,needs,jobs=[],artifacts=[],quality={},details={},links={},example=false}){
 const base="https://github.com/"+repository+"/actions/runs/"+runId;
 const states=new Set(["success","failure","skipped","cancelled"]);
 const rows=[],alerts=[],notes=[];
 const nav=(items=[],kind="info")=>items.map(x=>links[x.target]?badge(style,x.label,x.detail,kind,x.logo,links[x.target]):"").filter(Boolean).join(" ");
 const status=(kind,detail)=>badge(style,style.labels[kind]||kind,detail,kind,style.icons[kind]);
 const jobLink=j=>Number.isSafeInteger(j.id)?badge(style,"logs","go look",j.conclusion==="failure"?"failure":"info","githubactions",base+"/job/"+j.id):"";
 for(const [id,entry] of Object.entries(needs)){
  if(!states.has(entry.result))throw Error("Unknown job result");
  const spec=config.jobs?.[id]||{label:id,jobName:id};
  const related=jobs.filter(j=>j.name===spec.jobName||j.name.startsWith(spec.jobName+" / "));
  const actual=related.filter(j=>states.has(j.conclusion));
  const candidates=actual.length?actual:[{name:spec.label,conclusion:entry.result}];
  for(const job of candidates){
   let kind=job.conclusion;
   const failed=(job.steps||[]).filter(s=>s.conclusion==="failure").map(s=>s.name);
   let detail=failed.length?failed.join("; "):kind==="skipped"?"prerequisite or target not selected":"";
   if(id==="benchmark"&&entry.outputs?.status==="setup-required"&&kind==="success"){kind="warning";detail="private benchmark setup required";}
   else if(id==="benchmark"&&entry.outputs?.status==="unchanged"&&kind==="success")detail="inputs unchanged; no cloud writes";
   else if(id==="benchmark"&&entry.outputs?.measured==="true"&&kind==="success")detail="new measurement retained";
   if(job.name==="DevForum / topic"&&details.topic&&kind==="success")detail=(details.topic.changed?"topic updated":"topic unchanged")+"; "+details.topic.uploaded+" uploaded, "+details.topic.reused+" reused";
   if(job.name==="DevForum / posts"&&Array.isArray(details.posts)&&kind==="success")detail=details.posts.map(p=>p.tag+": "+(p.postId?"public reply":"private draft")+" ("+p.status+")").join("; ")||"no release posts to reconcile";
   const log=jobLink(job);
   rows.push([esc(job.name),status(kind),esc(detail||"–"),log?centered(log):"–"]);
   if(job.conclusion==="failure"||job.conclusion==="cancelled"){
    const spec=config.repairs?.[job.name]||{};
    let message=spec.failure||"Inspect the failed step and correct its cause before retrying.";
    let title=job.name+(failed.length?": "+failed.join(", "):"");
    let type="CAUTION";
    if(job.name==="Roblox / configure experience"&&details.experience){
     const d=details.experience;
     title+=" ("+String(d.classification||"UNKNOWN")+")";
     if(d.status)message+="\n> Roblox response: **HTTP "+esc(d.status)+"**"+(d.fields?" (`"+esc(d.fields)+"`)":"")+".";
     if(Array.isArray(d.details)&&d.details.length)message+="\n> "+d.details.map(esc).join("; ");
     if(d.phase==="metadata"&&d.status===400){type="WARNING";message+="\n> Open the experience overview, check the rejected metadata against the authored name/description, and correct the invalid fields. Retry `Publish → experience` after the correction.";}
     if(d.phase==="visibility"&&/^(ACCESS_DENIED|VERIFICATION_FAILED|ACTION_REQUIRED)$/.test(d.classification||"")){type="WARNING";message+="\n> Verify eligibility and genre, then open Audience → Content Ratings and complete the applicable questionnaire accurately. Retry `Publish → experience` only after prerequisites are met.";}
    }
    alerts.push("> [!"+type+"]\n> **"+esc(title)+"**\n>\n> "+message+actions([nav(spec.links,"warning"),log]));
   }
  }
 }
 if(needs.benchmark?.outputs?.status==="setup-required"&&config.benchmarkSetup){
  const s=config.benchmarkSetup;alerts.push("> [!WARNING]\n> **"+esc(s.title)+"**\n>\n> "+s.text+(s.steps?.length?"\n>\n"+s.steps.map((step,i)=>"> "+(i+1)+". "+step).join("\n"):"")+actions([nav(s.links,"warning")]));
 }
 if(details.topic&&!details.topic.changed&&details.topic.uploaded===0)notes.push("> [!NOTE]\n> Topic and native artwork matched the desired content. No post edit or upload was performed.");
 if(Array.isArray(details.posts))for(const p of details.posts){
  if(p.postId)notes.push("> [!NOTE]\n> Release `"+esc(p.tag)+"` already has a public reply (post "+esc(p.postId)+"). "+(p.status==="updated"?"It was updated in place.":"No new draft is expected."));
  else if(p.status==="saved"||p.status==="unchanged")notes.push("> [!TIP]\n> Release `"+esc(p.tag)+"` has a private composer draft."+actions([nav([{target:"drafts",label:"drafts",detail:"go finish it",logo:"lu:FilePenLine"}])]));
  else if(p.status==="existing-untracked")alerts.push("> [!WARNING]\n> Release `"+esc(p.tag)+"` has an older untracked composer draft. Review it before replacing it.");
 }
 const qrows=[];
 if(config.quality)for(const [name,label] of [["code-review-findings","code review"],["rules-audit-findings","rules audit"]]){
   const q=quality[name];
   if(!q||q.version!==1||!Array.isArray(q.diagnostics)){qrows.push([label,"unavailable","–","–"]);continue;}
   const actual=q.diagnostics.filter(x=>x&&!x.fixture),count=s=>actual.filter(x=>x.severity===s).length;
   qrows.push([label,count("error"),count("warning"),count("information")]);
   if(actual.length)notes.push("> [!NOTE]\n> **"+label+"**: "+actual.slice(0,10).map(x=>esc(x.file)+":"+esc(x.line)+" "+esc(x.message)).join("; ")+(actual.length>10?" (see artifacts for remaining findings).":""));
 }
 const failed=Object.values(needs).some(x=>x.result==="failure"),cancelled=Object.values(needs).some(x=>x.result==="cancelled");
 const warn=alerts.some(a=>a.startsWith("> [!WARNING]"));
 const outcome=failed?"failure":cancelled?"cancelled":warn?"warning":"success";
 const header=[badge(style,style.labels[outcome],failed?"execution failed":cancelled?"cancelled":warn?"needs attention":"completed",outcome,style.icons[outcome]),badge(style,"github","the logs","info","github",base),badge(style,"artifacts",String(artifacts.length),"pending","lu:Package",base+"#artifacts")].join("\n  ");
 const body=[example?"> [!NOTE]\n> Illustrative report (not a live publication result).":"","> Source: [`"+esc(sha.slice(0,12))+"`](https://github.com/"+repository+"/commit/"+sha+")","",alerts.length?"## what needs attention\n\n"+alerts.join("\n\n"):"## what needs attention\n\nNothing. splendid.","","## execution","",table(["Job","Status","Details","Logs"],rows),"",config.quality?"## code review\n\n"+table(["Check","Errors","Warnings","Info"],qrows)+"\n":"",...notes.map(x=>"\n"+x),"",artifacts.length?"<details>\n<summary>artifacts</summary>\n\n"+artifacts.filter(x=>Number.isSafeInteger(x.id)&&!x.expired).map(x=>"- ["+esc(x.name)+"]("+base+"/artifacts/"+x.id+")").join("\n")+"\n\n</details>":""].join("\n").trim();
 return template.replace(/\{\{(title|badges|body)\}\}/g,(_,k)=>({title:attr(config.title),badges:header,body})[k]).replace(/—/g,"–").replace(/ · /g,", ").replace(/·/g,",");
}
function resourceLinks(repository){
 const base="https://github.com/"+repository,dashboard="https://create.roblox.com/dashboard/creations";
 const links={publish:base+"/actions/workflows/publish.yml",benchmarkConfig:"https://github.com/"+repository+"/edit/source/config/benchmarks.json",setup:base+"/blob/source/tests/registry/benchmarks/README.md",dashboard,receipts:base+"/tree/main/state/devforum/uploads",drafts:"https://devforum.roblox.com/my/activity/drafts",secrets:"https://github.com/organizations/"+repository.split("/")[0]+"/settings/secrets/actions"};
 try{
  execFileSync("git",["fetch","--quiet","--no-tags","origin","refs/heads/main"],{stdio:"ignore",timeout:15000});
  const read=file=>JSON.parse(execFileSync("git",["show","FETCH_HEAD:state/"+file],{encoding:"utf8",stdio:["ignore","pipe","pipe"],timeout:10000}));
  for(const [key,file,field,prefix,suffix] of [["experience","roblox/testing.json","universeId",dashboard+"/experiences/","/overview"],["model","roblox/assets/registry.json","assetId","https://create.roblox.com/store/asset/",""]]){
   try{const id=String(read(file)[field]);if(/^[1-9]\d*$/.test(id))links[key]=prefix+id+suffix;}catch{}
  }
  try{const id=read("devforum/main.json").destination.topicId;if(Number.isSafeInteger(id)&&id>0)links.topic="https://devforum.roblox.com/t/"+id;}catch{}
 }catch{}
 return links;
}
function diagnosticArtifacts(inventory,env){
 const details={};
 for(const [name,key] of [["publication-experience-diagnostic","experience"],["publication-topic-result","topic"],["publication-post-results","posts"]]){
  if(!inventory.some(a=>a.name===name&&!a.expired&&a.size_in_bytes<1024*1024))continue;
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),"publication-report-"));
  try{
   execFileSync("gh",["run","download",env.GITHUB_RUN_ID,"--repo",env.GITHUB_REPOSITORY,"--name",name,"--dir",dir],{env,stdio:"ignore",timeout:30000});
   if(key==="posts")details[key]=fs.readdirSync(dir).filter(n=>/^[-\w.]+\.json$/.test(n)).map(n=>JSON.parse(fs.readFileSync(path.join(dir,n),"utf8")));
   else details[key]=JSON.parse(fs.readFileSync(path.join(dir,"result.json"),"utf8"));
  }catch{console.warn("Diagnostic artifact unavailable: "+name);}
  finally{fs.rmSync(dir,{recursive:true,force:true});}
 }
 return details;
}
async function main(){
 const e=process.env,config=JSON.parse(fs.readFileSync(e.REPORT_CONFIG,"utf8")),needs=JSON.parse(e.REPORT_RESULTS);
 const style=JSON.parse(fs.readFileSync("config/reports/style.json","utf8")),template=fs.readFileSync("config/reports/execution.md","utf8");
 const {collect,collectArtifacts,readQuality}=require(path.resolve("build/ci-packages/packages/reporting/report.cjs"));
 const context={repository:e.GITHUB_REPOSITORY,runId:e.GITHUB_RUN_ID,attempt:e.GITHUB_RUN_ATTEMPT,sha:e.GITHUB_SHA,api:e.GITHUB_API_URL,token:e.GH_TOKEN};
 let jobs=[],artifacts=[];
 try{jobs=await collect(context);}catch{console.warn("Job details unavailable");}
 try{artifacts=(await collectArtifacts(context)).artifacts;}catch{console.warn("Artifact inventory unavailable");}
 const quality=config.quality?readQuality(artifacts,context):{};
 fs.appendFileSync(e.GITHUB_STEP_SUMMARY,render(config,style,template,{...context,needs,jobs,artifacts,quality,details:diagnosticArtifacts(artifacts,e),links:resourceLinks(e.GITHUB_REPOSITORY)}));
}
module.exports={render,badge};
if(require.main===module)main().catch(error=>{console.error(error.message);process.exitCode=1;});
