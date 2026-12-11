"use strict";
const fs=require("node:fs"),path=require("node:path");
const Badge=require("../reporting/badges.cjs");
const {canonical,badge,api}=require("./summary.cjs");
const B=require("./benchmark-summary.cjs");
const SHA=/^[a-f0-9]{40}$/;
const shared=path.resolve("dependencies/managed/packages/ci-packages/documentation");
const {settings,namespace,previewHost}=require(path.join(shared,"config.cjs"));
const {cloudflareDeploy,verifyProjectHost}=require(path.join(shared,"publish.cjs"));
async function main(){
    const env=process.env;
    if(env.GITHUB_ACTIONS!=="true"||env.ACT==="true"||env.GITHUB_EVENT_NAME!=="workflow_dispatch"||
        env.GITHUB_REF!=="refs/heads/"+env.CI_DEFAULT_BRANCH||!/^\d+$/.test(env.BENCHMARK_PR||"")||
        !SHA.test(env.BENCHMARK_HEAD||"")||!SHA.test(env.GITHUB_SHA||""))throw Error("Trusted default branch dispatch required");
    const repository=env.GITHUB_REPOSITORY,pr=env.BENCHMARK_PR;
    const context={repository,pr,head:env.BENCHMARK_HEAD,base:env.GITHUB_SHA,repositoryId:env.GITHUB_REPOSITORY_ID};
    const current=async()=>{
        const p=api("GET","/repos/"+repository+"/pulls/"+pr);
        return p.state==="open"&&p.head.repo.full_name===repository&&p.base.repo.full_name===repository&&
            p.head.sha===context.head&&p.base.sha===context.base&&p.base.ref===env.CI_DEFAULT_BRANCH;
    };
    if(!await current())throw Error("PR revision or target branch changed");
    const input="build/pr-benchmark",receipt=JSON.parse(fs.readFileSync(path.join(input,"manifest.json"),"utf8"));
    if(!B.valid(receipt,context)||receipt.run!==env.GITHUB_RUN_ID)throw Error("Invalid benchmark receipt");
    const config=settings("config/targets.toml",env);
    if(!config.enabled||!config.shared)throw Error("Expected shared preview hosting");
    const alias=namespace(config)+"bench-pr-"+pr,site="build/pr-benchmark-site";
    const files=[];
    fs.mkdirSync(path.join(site,receipt.head),{recursive:true});
    for(const phase of ["cold","warm"])for(const name of ["base","head","diff","bars"]){
        const file=phase+"-"+name+".svg",source=path.join(input,file),stat=fs.lstatSync(source);
        if(!stat.isFile()||stat.size>1024*1024)throw Error("Invalid chart file");
        fs.copyFileSync(source,path.join(site,receipt.head,file));files.push(file);
    }
    fs.writeFileSync(path.join(site,"manifest.json"),JSON.stringify(receipt)+"\n");
    fs.writeFileSync(path.join(site,"index.html"),"<!doctype html><title>Registry benchmark charts</title><h1>Registry benchmark charts</h1>");
    const url=await cloudflareDeploy(config,{alias,sha:receipt.head,remove:false},{...env,PREVIEW_DIRECTORY:site});
    if(!B.address(url,context))throw Error("Unexpected chart deployment address");
    let verified=false;
    for(let attempt=0;attempt<5;attempt++){
        try{
            const response=await fetch(url+"manifest.json",{redirect:"error",signal:AbortSignal.timeout(5000)});
            if(response.ok){
                const live=await response.json();
                verified=B.valid(live,context)&&live.run===receipt.run;
                if(verified){
                    for(const file of files){
                        const image=await fetch(url+receipt.head+"/"+file,{method:"HEAD",redirect:"error",signal:AbortSignal.timeout(5000)});
                        if(!image.ok||!image.headers.get("content-type")?.startsWith("image/svg+xml")){verified=false;break;}
                    }
                }
            }
        }catch{verified=false;}
        if(verified)break;
        await new Promise(resolve=>setTimeout(resolve,3000));
    }
    if(!verified)throw Error("Published benchmark assets could not be verified");
    if(!await current())throw Error("PR changed after chart deployment");
    const comments=api("GET","/repos/"+repository+"/issues/"+pr+"/comments?per_page=100",undefined,true);
    const appSlug=env.SUMMARY_APP_SLUG;
    if(!appSlug)throw Error("Missing authenticated benchmark feedback App identity");
    const comment=canonical(comments,appSlug,receipt.head);
    if(!comment||!comment.body.includes("/commit/"+receipt.head+")"))throw Error("Current PR summary is not ready");
    const body=B.replaceSection(comment.body,B.section({url,receipt},await Badge.load(repository),badge));
    if(!await current())throw Error("PR changed before summary update");
    if(body!==comment.body)api("PATCH","/repos/"+repository+"/issues/comments/"+comment.id,{body});
}
async function retire(){
    const env=process.env,pr=env.BENCHMARK_PR;
    if(env.GITHUB_ACTIONS!=="true"||env.GITHUB_EVENT_NAME!=="pull_request_target"||!/^\d+$/.test(pr||""))throw Error("Trusted PR closure required");
    const p=api("GET","/repos/"+env.GITHUB_REPOSITORY+"/pulls/"+pr);
    if(p.state!=="closed"||p.base.repo.full_name!==env.GITHUB_REPOSITORY||p.head.repo.full_name!==env.GITHUB_REPOSITORY)return;
    const config=settings("config/targets.toml",env);
    if(!config.enabled||!config.shared)return;
    await verifyProjectHost(config,env);
    const alias=namespace(config)+"bench-pr-"+pr;
    // An alias that has never been deployed may not resolve in DNS.
    // Check the authenticated deployment inventory before fetching its receipt.
    const endpoint="https://api.cloudflare.com/client/v4/accounts/"+config.accountId+"/pages/projects/"+config.cloudflare_project+"/deployments";
    let found=false;
    for(let page=1;page<=30;page++){
        const res=await fetch(endpoint+"?env=preview&per_page=25&page="+page,{headers:{Authorization:"Bearer "+env.CLOUDFLARE_API_TOKEN},redirect:"error",signal:AbortSignal.timeout(30000)});
        if(!res.ok)throw Error("Benchmark deployment lookup failed");
        const data=await res.json();
        if(data.success!==true||!Array.isArray(data.result))throw Error("Invalid deployment inventory");
        if(data.result.some(record=>record.environment==="preview"&&record.deployment_trigger?.metadata?.branch===alias)){found=true;break;}
        if(page>=(data.result_info?.total_pages||1))break;
        if(page===30)throw Error("Deployment inventory exceeds lookup budget");
    }
    if(!found)return;
    const url="https://"+alias+"."+previewHost(config)+config.base+"manifest.json";
    const response=await fetch(url,{redirect:"error",signal:AbortSignal.timeout(5000)});
    if(response.status===404||response.status===410)return;
    if(!response.ok)throw Error("Cannot verify benchmark retirement target");
    const receipt=await response.json().catch(()=>null);
    if(!receipt||receipt.repository!==env.GITHUB_REPOSITORY||String(receipt.pr)!==pr)throw Error("Unexpected benchmark retirement target");
    await cloudflareDeploy(config,{alias,sha:p.head.sha,remove:true},env);
}
Promise.resolve().then(()=>process.argv[2]==="retire"?retire():main()).catch(e=>{console.error(e.message);process.exitCode=1;});
