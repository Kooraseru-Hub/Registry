"use strict";

const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { execFileSync } = require("node:child_process");

const current = process.env.CI_CURRENT_BENCHMARK;
const inputs = JSON.parse(process.env.CI_ORIGIN_INPUTS || "{}");
const run = current ? process.env.GITHUB_RUN_ID : inputs.benchmark_run;
const attempt = current ? process.env.GITHUB_RUN_ATTEMPT : inputs.benchmark_attempt;
if (!run) process.exit(0);
if (current && current !== "build/current-benchmark") throw Error("Invalid current benchmark artifact path");

const { GITHUB_REPOSITORY: repo, CI_ORIGIN_SHA: commit, CI_DEFAULT_BRANCH: branch } = process.env;
if (![run, attempt].every(value => typeof value === "string" && /^[1-9]\d*$/.test(value)) ||
    !/^[\w.-]+\/[\w.-]+$/.test(repo || "") || !/^[a-f0-9]{40}$/.test(commit || "")) {
    throw new Error("Invalid benchmark artifact reference");
}

if (!current) {
 const workflow = JSON.parse(execFileSync("gh", ["api", `repos/${repo}/actions/runs/${run}`], { encoding: "utf8" }));
 if (workflow.head_sha !== commit || workflow.head_branch !== branch || workflow.head_repository?.full_name !== repo ||
     !(workflow.path === ".github/workflows/source.yml" ? workflow.event === "push" : [".github/workflows/benchmark.yml",".github/workflows/publish.yml"].includes(workflow.path) && ["workflow_dispatch","push"].includes(workflow.event)) || workflow.conclusion !== "success") {
   throw new Error("Benchmark artifact does not belong to the trusted source revision");
 }
}

const readme = path.join(process.argv[2], "README.md");
const content = fs.readFileSync(readme, "utf8");
const placeholder = "benchmark image would be here";
if (content.split(placeholder).length !== 2) throw new Error("Expected one benchmark placeholder in the staged README");

const temporary = current || fs.mkdtempSync(path.join(os.tmpdir(), "registry-benchmark-"));
try {
    if (!current) execFileSync("gh", ["run", "download", run, "--repo", repo, "--name",
        `registry-benchmark-${commit}-${attempt}`, "--dir", temporary], { stdio: "inherit" });
    const { started, commit: measuredCommit, version, runtime, benchmarkUniverseId, benchmarkPlaceId } =
        JSON.parse(fs.readFileSync(path.join(temporary, "measurement.json"), "utf8"));
    if ((!current && measuredCommit !== commit) || typeof version !== "string" || !/^[1-9]\d*$/.test(version) ||
        typeof started !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(started) ||
        Number.isNaN(Date.parse(started)) || runtime !== "Roblox Open Cloud") {
        throw new Error("Invalid benchmark measurement metadata");
    }

    const directory = path.join(path.dirname(readme), "benchmarks");
    fs.mkdirSync(directory, { recursive: true });
    const rows = [["require", "Direct require"], ["registry", "Registry"]].map(([method, label]) => {
        const images = [["cold", "first loads"], ["warm", "cached lookups"]].map(([phase, workload]) => {
            const file = `${method}-${phase}-matrix.svg`;
            fs.copyFileSync(path.join(temporary, file), path.join(directory, file));
            return `  <img width="49%" src="benchmarks/${file}" alt="${label} ${workload}">`;
        });
        return ['<p align="center">', ...images, "</p>"].join("\n");
    });
    const testing = JSON.parse(fs.readFileSync("build/state/roblox/benchmark.json","utf8"));
    if (testing.universeId !== benchmarkUniverseId || testing.placeId !== benchmarkPlaceId) throw Error("Measurement belongs to a different benchmark place");
    const cache = require("../../state/benchmark-cache.cjs");
    const {methodology,paths} = JSON.parse(fs.readFileSync("config/benchmarks.json"));
    const identity = cache.inputs(commit, testing, methodology,{paths});
    cache.validateMeasurement({started,commit:measuredCommit,version,runtime,benchmarkUniverseId,benchmarkPlaceId},identity);
    const metadata = {
        started: started.replace("T", " ").replace("Z", " UTC"),
        runtime,
        version,
        commit: measuredCommit, benchmarkUniverseId, benchmarkPlaceId, fingerprint: identity.key,
    };
    const state = path.join(path.dirname(readme), "state", "benchmarks");
    const history = path.join(state, "history", run + "-" + attempt);
    fs.mkdirSync(history, {recursive:true});
    fs.writeFileSync(path.join(state, "latest.json"), JSON.stringify(metadata, null, 2) + "\n");
    fs.writeFileSync(path.join(history, "measurement.json"), JSON.stringify(metadata, null, 2) + "\n");
    for (const name of ["matrix.log","matrix-samples.csv"]) fs.copyFileSync(path.join(temporary,name),path.join(history,name));
    const measurement = fs.readFileSync("config/branches/measurement.html", "utf8").trim()
        .replace(/{{([a-z]+)}}/g, (_, key) => {
            if (!Object.hasOwn(metadata, key)) throw new Error("Unknown measurement field: " + key);
            return metadata[key];
        });
    fs.writeFileSync(readme, content.replace(placeholder, [
        '<div align="center">', ...rows, "</div>", measurement,
    ].join("\n\n")));

    // DevForum is rendered at build time from its pinned upload snapshot.
    // Do not attach new measurement metadata to older forum uploads.
} finally {
    if (!current) fs.rmSync(temporary, { recursive: true, force: true });
}
