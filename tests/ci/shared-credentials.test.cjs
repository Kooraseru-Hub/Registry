"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../..");
const workflow=name=>fs.readFileSync(path.join(root,".github/workflows",name+".yml"),"utf8");
test("Registry uses organization Roblox key without changing the internal process interfaces",()=>{
 assert.match(workflow("benchmark"),/ROBLOX_TEST_API_KEY: \$\{\{ secrets\.ROBLOX_API_KEY \}\}/);
 assert.match(workflow("publish"),/ROBLOX_ASSET_API_KEY: \$\{\{ secrets\.ROBLOX_API_KEY \}\}/);
});
test("App authentication is restricted to trusted follow-up jobs",()=>{
 const review=workflow("review"),job=review.split("\n  shared-app:\n")[1].split("\n  resolve:\n")[0];
 for(const c of ["workflow_run.name == 'Publish'","workflow_run.event == 'push'","workflow_run.conclusion == 'success'","workflow_run.head_branch == github.event.repository.default_branch","workflow_run.head_repository.full_name == github.repository"])assert.ok(job.includes(c),c);
 assert.match(job,/permission-metadata: read/);
 const source=review.split("\n  review:\n")[1].split("\n  preview:\n")[0];
 for(const j of [job,source]){
  assert.match(j,/uses: actions\/create-github-app-token@[a-f0-9]{40}/);
  assert.match(j,/app-id: \$\{\{ vars\.APP_ID \}\}/);
  assert.match(j,/private-key: \$\{\{ secrets\.APP_PRIVATE_KEY \}\}/);
  assert.doesNotMatch(j,/skip-token-revoke: true/);
  assert.doesNotMatch(j,/^\s+(owner|repositories):/m);
 }
 assert.match(source,/permission-actions: read/);
 assert.match(source,/permission-contents: read/);
 assert.match(source,/permission-pull-requests: write/);
 assert.match(source,/GH_TOKEN: \$\{\{ steps\.app\.outputs\.token \}\}/);
 assert.match(source,/REVIEW_APP_SLUG: \$\{\{ steps\.app\.outputs\.app-slug \}\}/);
 assert.doesNotMatch(workflow("ci"),/create-github-app-token|secrets\.APP_PRIVATE_KEY/);
});

test("preview deploy and retirement use shared credentials and Registry's renderer",()=>{
 for(const name of ["review","preview","retire"]){
  const source=workflow(name);
  assert.match(source,/CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_PAGES_API_TOKEN \}\}/);
  assert.match(source,/CLOUDFLARE_ACCOUNT_ID: \$\{\{ vars\.CLOUDFLARE_ACCOUNT_ID \}\}/);
  assert.doesNotMatch(source,/secrets\.CLOUDFLARE_API_TOKEN\b/);
 }
 for(const name of ["ci","preview"])assert.match(workflow(name),/node \.github\/components\/documentation\/pages\/build\/run\.cjs/);
 assert.doesNotMatch(workflow("ci"),/secrets\.CLOUDFLARE_PAGES_API_TOKEN/);
});
