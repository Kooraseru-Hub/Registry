"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs");
const {render}=require("./execution.cjs");
test("report fixture is produced by the actual renderer with isolated warnings and organization styling",()=>{
 const config=require("../../../../config/reports/publish.json"),style=require("../../../../config/reports/style.json");
 style.organization=require("../../../../tests/ci/fixtures/badge-theme.json");
 const template=fs.readFileSync("config/reports/execution.md","utf8");
 const result=render(config,style,template,{"repository":"Kooraseru-Hub/Registry","runId":46569883595,"sha":"049b79276537a64c40440ba4707e6670ef57dc6c","example":true,"artifacts":[{"name":"example-artifact","expired":false}],"needs":{"validate":{"result":"success"},"build":{"result":"success"},"required":{"result":"success"},"roblox":{"result":"failure"},"benchmark":{"result":"success","outputs":{"status":"setup-required"}},"forum":{"result":"success"}},"jobs":[{"name":"Validate / code review","conclusion":"success"},{"name":"Build / documentation","conclusion":"success"},{"name":"Roblox / configure experience","conclusion":"failure","id":142378404208,"steps":[{"name":"reconcile experience metadata","conclusion":"failure"}]},{"name":"Roblox / publish model","conclusion":"success"},{"name":"Benchmark / measure","conclusion":"success"},{"name":"DevForum / topic","conclusion":"success"},{"name":"DevForum / posts","conclusion":"success"}],"quality":{"code-review-findings":{"version":1,"diagnostics":[]},"rules-audit-findings":{"version":1,"diagnostics":[]}},"details":{"experience":{"phase":"metadata","classification":"REQUEST_REJECTED","status":400,"fields":"displayName,description","details":["Provider details will appear here when supplied."]},"topic":{"changed":false,"uploaded":0,"reused":14},"posts":[]},"links":{"experience":"https://create.roblox.com/dashboard/creations/experiences/10271273607/overview","publish":"https://github.com/Kooraseru-Hub/Registry/actions/workflows/publish.yml","dashboard":"https://create.roblox.com/dashboard/creations","setup":"https://github.com/Kooraseru-Hub/Registry/blob/source/tests/registry/benchmarks/README.md","drafts":"https://devforum.roblox.com/my/activity/drafts","benchmarkConfig":"https://github.com/Kooraseru-Hub/Registry/edit/source/config/benchmarks.json"}});
 assert.equal(result,fs.readFileSync("config/reports/example.md","utf8"));
 assert.match(result,/\[!WARNING\]/);
 assert.match(result,/HTTP 400/);
 assert.match(result,/color=/);
 assert.doesNotMatch(result,/gradient=|split=true|<h1\b/);
 assert.equal((result.match(/#artifacts/g)||[]).length,1);
 assert.match(result,/No post edit or upload was performed/);
 assert.doesNotMatch(result,/[—·]/);
 assert.doesNotMatch(result,/^>.*<a /m);
 assert.equal((result.match(/<table align="center">/g)||[]).length,2);
 assert.match(result,/## Execution/);
 assert.match(result,/where tf to publish/);
 assert.match(result,/^> 2\. .*Creator field/m);
 assert.match(result,/^> 6\. .*destination\.universeId.*destination\.placeId/m);
 assert.match(result,/metadata<\/td><\/tr>/);
 assert.match(result,/<\/div>\n\n> \[!WARNING\]/);
});

require("./badges.test.cjs");

test("artifact badge only appears when a downloadable artifact exists",()=>{
 const config=require("../../../../config/reports/close.json"),style={...require("../../../../config/reports/style.json"),organization:require("../../../../tests/ci/fixtures/badge-theme.json")};
 const template=fs.readFileSync("config/reports/execution.md","utf8");
 const base={repository:"Kooraseru-Hub/Registry",runId:1,sha:"a".repeat(40),needs:{retire:{result:"success"}}};
 for(const artifacts of [[],[{name:"expired",expired:true}],[null]])assert.doesNotMatch(render(config,style,template,{...base,artifacts}),/#artifacts|the evidence/);
 assert.equal((render(config,style,template,{...base,artifacts:[{name:"live",expired:false}]}).match(/#artifacts/g)||[]).length,1);
});
