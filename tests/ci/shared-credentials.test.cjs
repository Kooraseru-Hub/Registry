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
 assert.match(job,/needs: required/);
 assert.match(job,/github.event_name == 'push' && github.ref_name == github.event.repository.default_branch/);
 assert.match(review,/workflow_run.event == 'pull_request'/);
 assert.match(job,/permission-metadata: read/);
 const source=review.split("\n  review:\n")[1].split("\n  preview:\n")[0];
 for(const j of [job,source]){
  assert.match(j,/uses: actions\/create-github-app-token@[a-f0-9]{40}/);
  assert.match(j,/client-id: /);
  assert.doesNotMatch(j,/\n\s+app-id:/);
  assert.match(j,/private-key: \$\{\{ secrets\.APP_PRIVATE_KEY \}\}/);
  assert.doesNotMatch(j,/skip-token-revoke: true/);
  assert.doesNotMatch(j,/^\s+(owner|repositories):/m);
 }
 assert.match(source,/actions: read/);
 assert.doesNotMatch(source,/permission-actions: read|permission-contents: read/);
 assert.match(source,/permission-pull-requests: write/);
 assert.match(source,/GH_TOKEN: \$\{\{ steps\.app\.outputs\.token \}\}/);
 assert.doesNotMatch(source,/GH_TOKEN: \$\{\{ steps\.app\.outputs\.token \|\| github\.token \}\}/);
 assert.match(source,/if: steps\.installation\.outputs\.can-review != 'true'\n\s+run: exit 1/);
 assert.match(source,/GH_READ_TOKEN: \$\{\{ github\.token \}\}/);
 assert.match(source,/REVIEW_APP_SLUG: \$\{\{ steps\.installation\.outputs\.slug \}\}/);
 assert.doesNotMatch(workflow("ci"),/create-github-app-token|secrets\.APP_PRIVATE_KEY/);
});

test("preview deploy and retirement use shared credentials and Registry's renderer",()=>{
 for(const name of ["review","preview","retire-preview"]){
  const source=workflow(name);
  assert.match(source,/CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_PAGES_API_TOKEN \}\}/);
  assert.match(source,/CLOUDFLARE_ACCOUNT_ID: \$\{\{ vars\.CLOUDFLARE_ACCOUNT_ID \}\}/);
  assert.doesNotMatch(source,/secrets\.CLOUDFLARE_API_TOKEN\b/);
 }
 for(const name of ["build","preview"])assert.match(workflow(name),/node \.github\/components\/documentation\/pages\/build\/run\.cjs/);
 assert.doesNotMatch(workflow("ci"),/secrets\.CLOUDFLARE_PAGES_API_TOKEN/);
});

test("automatic workflow graph has only the isolated PR feedback handoff",()=>{
 const dir=path.join(root,".github/workflows");
 const files=fs.readdirSync(dir).filter(x=>x.endsWith(".yml"));
 assert.deepEqual(files.filter(x=>/^  workflow_run:/m.test(workflow(x.slice(0,-4)))),["retire-preview.yml","review.yml"]);
 for(const name of ["validate","build","github","roblox","forum"]){
  const stage=workflow(name);
  assert.match(stage,/^  workflow_call:/m);
  assert.doesNotMatch(stage,/^  (push|pull_request|pull_request_target|workflow_run|release|workflow_dispatch):/m);
 }
 for(const name of ["validate","build"])assert.doesNotMatch(workflow(name),/secrets\.(APP_PRIVATE_KEY|ROBLOX_API_KEY|DEVFORUM_USER_API_KEY|CLOUDFLARE_PAGES_API_TOKEN)/);
 assert.match(workflow("close"),/^  pull_request:\n    types: \[closed\]/m);
 assert.doesNotMatch(workflow("close"),/secrets\.|uses:|pull_request_target:/);
 assert.match(workflow("retire-preview"),/workflows: \[Close Pull Request\]/);
 assert.match(workflow("retire-preview"),/resolve\.cjs closed/);
 assert.match(workflow("retire-preview"),/REQUEST_SHA: \$\{\{ needs\.resolve\.outputs\.sha \}\}/);
 assert.doesNotMatch(workflow("pr-summary"),/^  pull_request_target:/m);
 assert.match(workflow("retire-preview"),/ref: \$\{\{ github\.sha \}\}/);
 assert.doesNotMatch(workflow("retire-preview"),/ref: \$\{\{ github\.event\.pull_request\.head/);
 assert.doesNotMatch(workflow("devforum"),/^  (push|pull_request):/m);
 assert.doesNotMatch(workflow("roblox"),/configure experience|experience-link|experience-run\.cjs|tryPlaceId/);
 assert.doesNotMatch(workflow("roblox"),/^  roblox-plan:/m);
 assert.match(workflow("roblox"),/name: compare model revision/);
});

test("previews consume the shared organization project without a repository-specific hostname",()=>{
 const config=fs.readFileSync(path.join(root,"config/targets.toml"),"utf8");
 assert.match(config,/^shared = true$/m);
 assert.match(config,/^enabled = true$/m);
 assert.doesNotMatch(config,/^cloudflare_(project|domain)\s*=/m);
 for(const name of ["build","review","preview","retire-preview","publish"]){
  assert.match(workflow(name),/CLOUDFLARE_PAGES_PROJECT: \$\{\{ vars\.CLOUDFLARE_PAGES_PROJECT \}\}/);
 }
 assert.doesNotMatch(workflow("build"),/secrets\.CLOUDFLARE_PAGES_API_TOKEN/);
});

require("../../.github/components/quality/code-review/app-installation.test.cjs");

require("../../.github/components/governance/state/benchmark.test.cjs");

require("../../.github/components/quality/reporting/execution.test.cjs");


test("persistent storage is isolated to trusted publication and does not replace temporary artifacts",()=>{
 const publish=workflow("publish"),job=publish.split("\n  storage:\n")[1].split("\n  report:\n")[0];
 assert.match(job,/github\.ref_name == github\.event\.repository\.default_branch/);
 assert.match(job,/needs\.required\.result == 'success'/);
 assert.match(job,/github\.event_name == 'push'/);
 assert.match(job,/inputs\.target == 'storage'/);
 assert.match(job,/RCLONE_OAUTH: \$\{\{ secrets\.RCLONE_OAUTH \}\}/);
 assert.match(job,/RCLONE_CLIENT_SECRET: \$\{\{ secrets\.RCLONE_CLIENT_SECRET \}\}/);
 assert.match(job,/RCLONE_CLIENT_ID: \$\{\{ vars\.RCLONE_CLIENT_ID \}\}/);
 assert.match(job,/ref: [a-f0-9]{40}/);
 assert.match(job,/name: roblox-model/);
 assert.match(job,/name: documentation/);
 assert.match(job,/name: persistent-storage-receipt/);
 assert.doesNotMatch(workflow("ci")+workflow("validate")+workflow("build")+workflow("review"),/RCLONE_OAUTH|RCLONE_CLIENT_SECRET/);
 assert.doesNotMatch(job,/rclone (?:sync|purge|delete)/);
});

test("manual storage migration preflight backs up immutable main without deleting state",()=>{
 const job=workflow("publish").split("\n  storage:\n")[1].split("\n  report:\n")[0];
 assert.match(job,/git -C build\/storage-package archive "\$head"/);
 assert.match(job,/migration\/main\/\$head/);
 assert.match(job,/legacy-main-storage-receipt/);
 assert.match(job,/github\.event_name == 'workflow_dispatch' && inputs\.target == 'storage'/);
 assert.doesNotMatch(job,/git push|rclone (?:delete|purge|sync)/);
});

test("accepted pushes archive measurements before pruning raw history; legacy backups are manual",()=>{
 const publish=workflow("publish"),forum=workflow("forum");
 const caller=publish.split("\n  forum:\n")[1].split("\n  storage:\n")[0];
 assert.match(caller,/needs: \[required, authorize, initialize-state, benchmark, storage\]/);
 assert.match(caller,/needs\.storage\.result == 'success'/);
 assert.doesNotMatch(forum,/BACKED_UP_MAIN/);
 assert.match(workflow("benchmark"),/if: needs\.plan\.outputs\.status == 'measure'/);
 assert.match(workflow("benchmark"),/benchmark-cache\.cjs save/);
 const storage=publish.split("\n  storage:\n")[1].split("\n  state-backup:\n")[0];
 assert.match(storage,/needs: \[required, authorize, initialize-state\]/);
 assert.doesNotMatch(storage,/needs\.benchmark|registry-benchmark-/);
 assert.doesNotMatch(storage,/GITHUB_STEP_SUMMARY/);
 assert.match(forum,/rm -rf build\/github\/branches\/main\/state\/benchmarks\/history/);
 assert.match(publish,/name: verify publication state/);
 assert.match(publish,/mode: verify/);
 assert.doesNotMatch(fs.readFileSync(path.join(root,"content/devforum/main/replies/2.0.0.md"),"utf8"),/<img|shieldcn\.dev/);
 assert.equal(fs.existsSync(path.join(root,"config/publishing/roblox/experiences")),false);
});

test("trusted publication uses Drive while PR validation uses fixtures",()=>{
 const p=workflow("publish"),migration=p.split("\n  initialize-state:\n")[1].split("\n  roblox:\n")[0];
 assert.match(migration,/mode: initialize/);
 assert.match(migration,/oauth: \$\{\{ secrets\.RCLONE_OAUTH \}\}/);
 for(const name of ["build","validate"]){
  assert.match(workflow(name),/mode: fixture/);
  assert.doesNotMatch(workflow(name),/RCLONE_OAUTH|RCLONE_CLIENT_SECRET|mode: load/);
 }
 for(const name of ["benchmark","github","roblox","forum","devforum"]){
  assert.match(workflow(name),/mode: load/);
  assert.doesNotMatch(workflow(name),/packages\/state@|refs\/heads\/ci-state/);
 }
 for(const name of ["publish","devforum"])assert.match(workflow(name),/group: publication-state-\$\{\{ github\.repository \}\}/);
 assert.match(workflow("forum"),/drive\.cjs publish/);
 assert.match(workflow("forum"),/mv build\/github\/branches\/main\/state build\/state-publication/);
 assert.match(p.split("\n  state-backup:\n")[1],/mode: verify/);
 const migrationCode=fs.readFileSync(path.join(root,".github/components/governance/state/drive.cjs"),"utf8");
 assert.match(migrationCode,/j\.initialize\(initial,legacy\)/);
 assert.match(migrationCode,/assert\.deepEqual\(await collect\(restored\),initial/);
 assert.ok(migrationCode.indexOf("await j.prepare(")<migrationCode.indexOf('git(["push"'));
 assert.match(migrationCode,/await j\.recover\(after\)/);
});

test("all selected publication paths require current revision admission and nested proofs",()=>{
 const publish=workflow("publish");
 assert.match(publish,/name: Publication Required/);
 assert.match(publish,/needs\.authorize\.outputs\.automatic == 'true'/);
 assert.match(publish,/\.outputs\.verified == "true"/);
 for(const file of ["github","forum","benchmark"])assert.match(workflow(file),/value: \$\{\{ jobs\.completion\.outputs\.verified \}\}/);
});
