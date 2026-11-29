"use strict";
const fs=require("node:fs"),path=require("node:path"),test=require("node:test"),assert=require("node:assert/strict");
const root=path.resolve(__dirname,"../../../../.."),output=path.join(root,"build/github/pages");
const config=require(path.join(root,"config/publishing/pages/main.json"));
const routes=["","getting-started/installation","getting-started/quickstart","guides/registration","guides/resolution","guides/organization","guides/contexts","guides/types","guides/errors","guides/caching","guides/patterns","reference","reference/libraries/registry","learn/migration","learn/migration/1.0.0","learn/migration/1.1.0","learn/migration/2.0.0","resources/benchmarks","resources/faq","release-notes"];
const read=route=>fs.readFileSync(path.join(output,route,"index.html"),"utf8");
test("all documentation routes are generated for each configured locale",()=>{
 for(const locale of config.locales){
  const prefix=locale==="en"?"":locale.toLowerCase()+"/";
  for(const route of routes) {
   const html=read(prefix+route);
   assert.match(html,/docs-project-brand/);
   assert.match(html,/class="sidebar-content"[^>]*data-consistent-geometry/);
   const header=html.match(/<div class="docs-reference-rail-header"[^>]*>([\s\S]*?)<\/div>/);
   assert.ok(header);
   assert.doesNotMatch(header[1],/<(?:a|button|svg)\b/);
  }
 }
 assert.ok(fs.existsSync(path.join(output,"images/favicon.png")));
});
test("native API index and reference are separate from the guide homepage",()=>{
 assert.match(read(""),/data-docs-layout="article"/);
 const index=read("reference");
 assert.match(index,/data-docs-layout="index"/);
 assert.match(index,/docs-index-group/);
 assert.match(index,/Libraries \(1\)/);
 assert.match(index,/href="[^"]*\/reference\/libraries\/registry\/"/);
 const reference=read("reference/libraries/registry");
 assert.match(reference,/data-api-summary/);
 for(const member of ["register","get"]){
  assert.ok(reference.includes('id="'+member+'"'));
  assert.ok(reference.includes('href="#'+member+'"'));
 }
 for(const title of ["Functions Reference","Methods Reference","Parameters","Returns"])assert.ok(reference.includes(title));
});
test("authored translations take precedence and untranslated routes offer safe fallback",()=>{
 for(const [locale,title] of [["ja-jp","インストール"],["es-es","Instalación"],["pt-br","Instalação"]]){
  const html=read(locale+"/getting-started/installation");
  assert.ok(html.includes(title));
  assert.doesNotMatch(html,/data-auto-translation(?:[=\s>])/);
  assert.match(read(locale+"/guides/caching"),/data-auto-translation(?:[=\s>])/);
 }
 assert.match(read("de-de/guides/types"),/data-auto-translation(?:[=\s>])/);
});
test("release notes originate from authored release records",()=>{
 const html=read("release-notes");
 for(const version of ["1.0.0","1.1.0","2.0.0"])assert.ok(html.includes(version));
});
