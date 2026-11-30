"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const root=path.resolve(__dirname,"../..");
const workflow=name=>fs.readFileSync(path.join(root,".github/workflows",name+".yml"),"utf8");
test("Registry uses organization Roblox key without changing the internal process interfaces",()=>{
 assert.match(workflow("benchmark"),/ROBLOX_TEST_API_KEY: \$\{\{ secrets\.ROBLOX_API_KEY \}\}/);
 assert.match(workflow("roblox"),/ROBLOX_ASSET_API_KEY: \$\{\{ secrets\.ROBLOX_API_KEY \}\}/);
});
test("App authentication is restricted to trusted follow-up jobs",()=>{
 const review=workflow("review"),publish=workflow("publish"),job=publish.split("\n  shared-app:\n")[1].split("\n  initialize-state:\n")[0];
 assert.match(review,/workflows: \[CI\]/);
 assert.doesNotMatch(review,/workflow_run\.name == 'Publish'|\n  shared-app:/);
 assert.match(job,/needs: build/);
 assert.match(job,/github.event_name == 'push' && github.ref_name == github.event.repository.default_branch/);
 assert.match(review,/workflow_run.event == 'pull_request'/);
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
 for(const name of ["review","preview","close"]){
  const source=workflow(name);
  assert.match(source,/CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_PAGES_API_TOKEN \}\}/);
  assert.match(source,/CLOUDFLARE_ACCOUNT_ID: \$\{\{ vars\.CLOUDFLARE_ACCOUNT_ID \}\}/);
  assert.doesNotMatch(source,/secrets\.CLOUDFLARE_API_TOKEN\b/);
 }
 for(const name of ["build","preview"])assert.match(workflow(name),/node \.github\/components\/documentation\/pages\/build\/run\.cjs/);
 assert.doesNotMatch(workflow("ci"),/secrets\.CLOUDFLARE_PAGES_API_TOKEN/);
});
