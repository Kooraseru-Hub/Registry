"use strict";
const fs=require("node:fs"),path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../../../../.."),output=path.join(root,"build/github/pages");
test("public routes and Creator Hub renderer output",()=>{
 for(const route of ["","getting-started","configuration","learn/migration","learn/lookup-results","reference","reference/functions/register","reference/registry/get","reference/types/registry","reference/types/resolvable","benchmarks","resources/benchmark-methodology"]){
  const html=fs.readFileSync(path.join(output,route,"index.html"),"utf8");
  assert.match(html,/docs-project-brand/);
  assert.match(html,/Registry/);
 }
 assert.ok(fs.existsSync(path.join(output,"images/favicon.png")));
 assert.match(fs.readFileSync(path.join(output,"reference/index.html"),"utf8"),/data-api-summary/);
});
