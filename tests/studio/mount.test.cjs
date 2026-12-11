"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const root = path.resolve(__dirname, "../..");

test("shared Studio benchmark runner is mounted for Roblox analysis", () => {
    execFileSync(process.execPath, [".vscode/config/luau/generate-sourcemap.cjs"], { cwd: root });
    const map = JSON.parse(fs.readFileSync(path.join(root, "sourcemap.json"), "utf8"));
    const storage = map.children.find(child => child.className === "ReplicatedStorage");
    assert.ok(storage);
    assert.deepEqual(storage.children.find(child => child.name === "ScaffoldBenchmarkRunner"), {
        name: "ScaffoldBenchmarkRunner",
        className: "ModuleScript",
        filePaths: ["tests/studio/benchmark/Runner.luau"],
    });
});
