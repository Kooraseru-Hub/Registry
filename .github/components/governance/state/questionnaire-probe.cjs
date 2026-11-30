"use strict";
const fs=require("node:fs");
const origin="https://apis.roblox.com";
const base=origin+"/experience-questionnaire/v1";
async function probe(universeId,{key,request=fetch}={}){
  if(typeof universeId!=="string"||!/^[1-9]\d{0,19}$/.test(universeId))throw Error("Invalid universe ID");
  if(typeof key!=="string"||!key||/[\r\n]/.test(key))throw Error("Missing or invalid Open Cloud key");
  async function get(url,authenticated){
    try{
      const response=await request(url,{method:"GET",headers:{Accept:"application/json",...(authenticated?{"x-api-key":key}:{})},redirect:"error",credentials:"omit",cache:"no-store",signal:AbortSignal.timeout(15000)});
      let data=null;
      if(response.ok){try{data=await response.json();}catch{}}
      return {status:response.status,data};
    }catch{return {status:"transport-error",data:null};}
  }
  const url=base+"/questionnaires/"+universeId+"/latest";
  const anonymous=await get(url,false);
  const authenticated=await get(url,true);
  const id=authenticated.data?.questionnaireId;
  const valid=typeof id==="string"&&/^[A-Za-z0-9_-]{1,128}$/.test(id);
  const result={anonymousLatest:anonymous.status,apiKeyLatest:authenticated.status,questionnaireIdReturned:valid};
  if(valid&&authenticated.status===200){
    const questions=await get(base+"/questionnaires/"+encodeURIComponent(id)+"?localeCode=en_us",true);
    result.apiKeyQuestions=questions.status;
    result.questionnaireReturned=!!questions.data?.questionnaire;
  }
  // Never print raw responses, headers, identifiers, or credentials.
  return result;
}
module.exports={probe};
if(require.main===module){
  (async()=>{
    const env=process.env;
    if(env.GITHUB_ACTIONS!=="true"||env.ACT==="true"||!["push","workflow_dispatch"].includes(env.GITHUB_EVENT_NAME)||!env.CI_DEFAULT_BRANCH||env.GITHUB_REF!=="refs/heads/"+env.CI_DEFAULT_BRANCH)throw Error("Trusted default branch required");
    const file=process.argv[2];
    if(!file)throw Error("Expected resolved experience configuration");
    if(!fs.existsSync(file)){console.log("No demonstration experience configured");return;}
    const config=JSON.parse(fs.readFileSync(file,"utf8"));
    console.log("Questionnaire authentication probe: "+JSON.stringify(await probe(config.universeId,{key:env.ROBLOX_ASSET_API_KEY})));
  })().catch(error=>{console.error(error.message);process.exitCode=1;});
}
