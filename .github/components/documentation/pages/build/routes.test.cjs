"use strict";
const fs=require("node:fs"),path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../../../../.."),output=path.join(root,"build/github/pages");
test("public routes and Creator Hub renderer output",()=>{
 for(const route of ["","learn/getting-started","learn/migration","reference"]){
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


test("overview is a native full-width API index",()=>{
 const html=fs.readFileSync(path.join(output,"index.html"),"utf8");
 assert.match(html,/data-docs-layout="index"/);
 assert.match(html,/docs-index-group/);
 assert.match(html,/aria-label="Reference categories"/);
 assert.ok(html.includes("Libraries (1)"));
 assert.match(html,/href="[^"]*\/reference\/"[^>]*><span[^>]*>Registry<\/span>/);
});

test("standalone sidebar has no parent link",()=>{
 for(const route of ["","reference","learn/migration"]){
  const html=fs.readFileSync(path.join(output,route,"index.html"),"utf8");
  const header=html.match(/<div class="docs-reference-rail-header"[^>]*>([\s\S]*?)<\/div>/);
  assert.ok(header);
  assert.doesNotMatch(header[1],/<(?:a|button|svg)\b/);
 }
});
