"use strict";
const test=require("node:test"),assert=require("node:assert/strict");
const {probe}=require("./questionnaire-probe.cjs");
test("compare anonymous and key authentication using GET only; reject redirects and redact results",async()=>{
 const calls=[];
 const result=await probe("42",{key:"test-secret",request:async(url,opts)=>{
   calls.push({url,opts});
   assert.equal(new URL(url).origin,"https://apis.roblox.com");
   assert.equal(opts.method,"GET");
   assert.equal(opts.redirect,"error");
   assert.equal(opts.credentials,"omit");
   if(!opts.headers["x-api-key"])return new Response(null,{status:401});
   if(url.endsWith("/latest"))return Response.json({questionnaireId:"q1",secret:"test-secret"});
   return Response.json({questionnaire:{questions:[]}});
 }});
 assert.deepEqual(result,{anonymousLatest:401,apiKeyLatest:200,questionnaireIdReturned:true,apiKeyQuestions:200,questionnaireReturned:true});
 assert.equal(calls.length,3);
 assert.equal(calls[0].opts.headers["x-api-key"],undefined);
 assert.equal(calls[1].opts.headers["x-api-key"],"test-secret");
 assert.equal(calls[2].url,"https://apis.roblox.com/experience-questionnaire/v1/questionnaires/q1?localeCode=en_us");
 assert.ok(!JSON.stringify(result).includes("test-secret"));
});
test("denied API key and unsafe identifiers never trigger subsequent calls",async()=>{
 let calls=0;
 const deny=await probe("42",{key:"key",request:async()=>{calls++;return new Response(null,{status:403})}});
 assert.deepEqual(deny,{anonymousLatest:403,apiKeyLatest:403,questionnaireIdReturned:false});
 assert.equal(calls,2);
 calls=0;
 const invalid=await probe("42",{key:"key",request:async()=>{calls++;return Response.json({questionnaireId:"../../other"})}});
 assert.equal(invalid.questionnaireIdReturned,false);
 assert.equal(calls,2);
 await assert.rejects(probe("../42",{key:"key"}),/Invalid universe ID/);
});
