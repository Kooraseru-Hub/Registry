"use strict";
const fs=require("node:fs"),path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../../../../.."),output=path.join(root,"build/github/pages");
test("public routes and Creator Hub renderer output",()=>{
 for(const route of ["","getting-started","configuration","learn/migration","learn/lookup-results","reference","benchmarks","resources/benchmark-methodology"]){
  const html=fs.readFileSync(path.join(output,route,"index.html"),"utf8");
  assert.match(html,/docs-project-brand/);
  assert.match(html,/Registry/);
 }
 assert.ok(fs.existsSync(path.join(output,"images/favicon.png")));
 const reference=fs.readFileSync(path.join(output,"reference/index.html"),"utf8");
 assert.match(reference,/data-api-summary/);
 for(const member of ["register","get"]){
   assert.ok(reference.includes('id="'+member+'"'),"Missing generated member "+member);
   assert.ok(reference.includes('href="#'+member+'"'),"Missing summary anchor "+member);
 }
 assert.match(reference,/Functions Reference/);
 assert.match(reference,/Methods Reference/);
 assert.match(reference,/Parameters/);
 assert.match(reference,/Returns/);
 assert.doesNotMatch(reference,/reference\/functions\/register\//);
});
