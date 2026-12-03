"use strict";
const test=require("node:test"),assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const {retryRead,github}=require("../../.github/components/quality/workflows/retry-read.cjs");
const root=path.resolve(__dirname,"../..");
const workflow=name=>fs.readFileSync(path.join(root,".github/workflows",name+".yml"),"utf8");
test("transient reads back off, permanent failures and writes are not replayed",()=>{
    const waits=[];let calls=0;
    assert.equal(retryRead(()=>{if(++calls<4)throw Error("HTTP 503");return "ok";},{wait:ms=>waits.push(ms),notify:()=>{}}),"ok");
    assert.deepEqual(waits,[1000,2000,4000]);
    calls=0;assert.throws(()=>retryRead(()=>{calls++;throw Error("HTTP 403");},{wait:()=>{},notify:()=>{}}),/403/);assert.equal(calls,1);
    for(const method of ["POST","PATCH","DELETE"]){calls=0;assert.throws(()=>github(["api","--method",method,"example"],{},()=>{calls++;throw Error("HTTP 503");}),/503/);assert.equal(calls,1);}
    calls=0;assert.throws(()=>retryRead(()=>{calls++;throw Error("HTTP 429");},{wait:()=>{},notify:()=>{}}),/429/);assert.equal(calls,4);
});
test("draft and ready transitions run validation, while the required gate ignores reporting availability",()=>{
    const ci=workflow("ci");
    assert.match(ci,/types: \[opened, reopened, synchronize, ready_for_review, converted_to_draft, closed\]/);
    assert.doesNotMatch(ci,/\.draft\b/);
    const gate=ci.split("\n  required:\n")[1].split("\n  report:\n")[0];
    assert.match(gate,/needs: \[policy, validate, build\]/);assert.match(gate,/jq -e/);
    assert.doesNotMatch(gate,/execution\.cjs|continue-on-error|dependencyLoader/);
    assert.match(ci,/report:\n[\s\S]*continue-on-error: true/);
});
test("publication and release events route to trusted workers without relaxing admission",()=>{
    const source=workflow("source"), manual=workflow("manual"), publish=workflow("publish");
    assert.match(source,/if: github.event_name == 'push'\n    uses: \.\/\.github\/workflows\/publish\.yml/);
    assert.match(source,/if: github.event_name == 'release'\n    uses: \.\/\.github\/workflows\/devforum\.yml/);
    assert.match(manual,/confirm_publication: \$\{\{ inputs\.confirm_publication \}\}/);
    assert.match(publish,/authorize:\n[\s\S]*?REVISION: \$\{\{ inputs\.revision \}\}/);
    assert.match(publish,/run: node \.github\/components\/quality\/workflows\/publication-plan\.cjs/);
    const dispatcher=manual.split("\n  benchmark:\n")[1].split("\n  release-posts:\n")[0];
    assert.doesNotMatch(dispatcher,/RCLONE|DEVFORUM|APP_PRIVATE_KEY/);
    assert.match(workflow("pr-benchmark-cloud"),/\.head\.repo\.full_name == \$repo.*\.head\.sha == \$head/);
});
test("queued writes cannot cancel one another and PR preview paths share a group",()=>{
    for(const name of ["publish","maintenance","review","preview","devforum"]){
        const s=workflow(name);assert.match(s,/queue: max/);assert.doesNotMatch(s,/cancel-in-progress: true/);
    }
    const review=workflow("review");
    assert.equal(fs.existsSync(path.join(root,".github/workflows/pr-summary.yml")),false);
    assert.match(review,/workflow_call:/);
    assert.ok(review.indexOf("name: update pull request summary") < review.indexOf("name: replace native review comments"));
    assert.match(review,/group: ci-pr-\$\{\{ needs.resolve.outputs.pr \}\}/);
    assert.match(workflow("preview"),/format\('ci-pr-\{0\}', inputs.preview_pr\)/);
    assert.match(workflow("ci"),/cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/);
});

test("manual summary recovery uses current PR identity and rejects old or unrelated CI runs",()=>{
    const {recover}=require("../../.github/components/quality/code-review/recover-summary.cjs");
    const repository="owner/repo",sha="a".repeat(40),base={ref:"source",repo:{id:1,full_name:repository}};
    const head={id:1,full_name:repository};
    const pr={number:42,state:"open",base,head:{repo:head,sha,ref:"feature/test"}};
    const event={repository:{id:1,full_name:repository,default_branch:"source"}};
    const env={GITHUB_REPOSITORY:repository,GITHUB_EVENT_NAME:"workflow_dispatch",GITHUB_REF:"refs/heads/source",RECOVERY_PR:"42"};
    const run={id:99,run_attempt:1,workflow_id:10,event:"pull_request",status:"completed",conclusion:"success",repository:{id:1},head_sha:sha,head_repository:head,head_branch:"feature/test",pull_requests:[{number:42}]};
    const get=p=>p.includes("/actions/runs/")?run:p.includes("/actions/workflows/")?{id:10,path:".github/workflows/ci.yml"}:p.includes("/pulls?")?[pr]:pr;
    assert.deepEqual(recover(event,env,get),{pr:"42",sha,status:"pending",run:""});
    assert.deepEqual(recover(event,{...env,RECOVERY_RUN:"99"},get),{pr:"42",sha,status:"success",run:"99"});
    run.head_sha="b".repeat(40);assert.throws(()=>recover(event,{...env,RECOVERY_RUN:"99"},get),/current PR head/);
    run.head_sha=sha;run.workflow_id=11;assert.throws(()=>recover(event,{...env,RECOVERY_RUN:"99"},get),/Unexpected intake/);
    assert.throws(()=>recover(event,{...env,GITHUB_REF:"refs/heads/feature"},get),/default-branch/);
});

test("execution reports use Registry's pinned collectors instead of the incompatible loader",()=>{
    for(const name of ["ci","review"]){
        const report=workflow(name).split("\n  report:\n")[1];
        assert.match(report,/path: build\/ci-packages/);
        assert.doesNotMatch(report,/--only tools\.reporting/);
    }
});
