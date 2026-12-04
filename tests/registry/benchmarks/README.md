# Registry benchmarks

Run the matrix and generate a README preview from MSYS2, Git Bash, or WSL:

~~~bash
node dependencies/packages/checks/testSuites/run.cjs registry --benchmark
~~~

The benchmark writes charts, raw samples, and measurement metadata under build/artifacts/benchmarks. Studio runs paired trials with identical workloads. The benchmark alternates method order and excludes fixture setup, registration, warmup, and checksum validation from the timed loops.

## Private Open Cloud benchmark setup

> [!IMPORTANT]
> Create a separate private benchmark experience. CI will overwrite its start place with generated benchmark content. Never use the public demonstration or an existing production experience.

1. Open Roblox Studio and create a new Baseplate.
2. Select **File > Publish to Roblox** (or **Publish As > Create new experience**). In the Creator field, select the organization that owns the project, rather than your personal account.
3. Give the experience a recognizable name (for Registry, `Registry - Benchmark`) and publish it. Keep its visibility private.
4. Open the [Creator Dashboard](https://create.roblox.com/dashboard/creations), select the same group, and use the experience tile's menu to **Copy Universe ID**.
5. Open the experience's Places section and select the start place. Its configuration URL follows the form `/dashboard/creations/experiences/<universeId>/places/<placeId>/configure`. Copy the second ID as the root Place ID.
6. Check the [existing Open Cloud key](https://create.roblox.com/dashboard/credentials). It must be able to read the new universe and place, publish place versions, and create/read Luau execution tasks. If restricted by experience, add the new experience to its access list. Do not create a new key unless necessary.
7. Edit [`config/benchmarks.json`](https://github.com/Kooraseru-Hub/Registry/edit/source/config/benchmarks.json), set `destination.universeId` and `destination.placeId` to the two IDs as strings, and merge to `source`. No manual benchmark workflow is needed.

The workflow verifies private visibility and root identity, rejects the demonstration's IDs, persists `state/roblox/benchmark.json`, measures and attaches the results. The first source push after configuration measures automatically. Subsequent pushes fingerprint the configured source and harness paths, the private test destination, and the methodology. Unchanged inputs reuse a verified bundle and do not run Windows or Open Cloud again. A release cannot publish without a fresh measurement or a verified matching bundle. Measurements are stored in Drive before release so a publication retry does not repeat the measurement. Increment `methodology` in `config/benchmarks.json` when changing how benchmarks are measured or deliberately invalidating cached results. You do not need to provide the IDs again.

Roblox does not expose a documented Open Cloud create-experience/place operation. Initial creation is a one-time manual prerequisite; no Roblox session cookie, additional service, or passkey is needed by CI.

See Roblox's [publishing guide](https://create.roblox.com/docs/production/publishing/publish-games-and-places), [ID reference](https://create.roblox.com/docs/cloud/guides/experience-icons-and-thumbnails), and [API key documentation](https://create.roblox.com/docs/cloud/auth/api-keys).

CI builds the exact Studio place fixture without credentials using `node tests/registry/benchmarks/cloud.cjs --prepare`. That verifies assembly, not Roblox timings.

## Pre-merge binary comparisons

Use **Manual → benchmark** on the default branch and enter the PR number and exact reviewed candidate commit SHA. This is deliberately an explicit authorization for the candidate's Luau to execute inside the dedicated private Roblox experience. Do not authorize unreviewed or fork code. The trusted default branch builds the models from Git objects without checking out or executing candidate JavaScript, shell scripts or workflows. Roblox code itself is not sandboxed from experience services: the destination must remain disposable and isolated, and candidate source must be reviewed.

The comparison uses the existing 30×30 matrix and four trials per cell for both revisions, with the same trusted Matrix/Work modules. Twelve binary tasks alternate the base/candidate order across cold/warm workload groups, use version 1, and reject mismatched engine versions or incomplete samples. Independent execution sessions may run on different workers; cloud timing noise is not eliminated. No automatic performance regression gate is enabled until repeatability is measured. No saved place or Creator Store uploads occur on this path. Raw logs and CSV are retained in the run artifact. Eight SVGs use the existing palette, shared absolute scales and symmetric log-ratio difference scales; they are published through a separate PR chart preview and inserted before Validation in the existing summary comment as a flat two-column, four-row chart grid (cold/warm columns, baseline/candidate/difference/bar comparison rows). No collapsible sections, extra badges, or numerical table. The preview alias is retired on PR closure. A changed base or candidate invalidates the displayed receipt.

PR comparisons use **Manual → pr-benchmark** (the previous `benchmark` option still works). Choose `source`, enter the PR number and exact reviewed candidate SHA, then select `confirm_benchmark`. Each Roblox task contains both revisions and half the trials for one matrix group. The second task flips the order for that same group and runs the other half, so every cell includes both orders. The charts retain the centered side-by-side grids, and the artifact records the exact pair, engine and task order. Unpaired legacy results do not qualify as fresh measurements. Automatic Source and release benchmarks are unchanged.

## Automatic PR comparisons

After Pull Request CI completes successfully, PR Follow-up automatically queues a paired measurement for a current, open, non-draft same-repository PR that changes the configured benchmark source. Both `CI Required` and `Code Warnings` must be green. Duplicate requests for the same base/head pair are ignored. The manual control remains available for deliberate retries and other measurements.

Create `roblox-pr-benchmark` with required reviewers and default-branch-only deployments. Make the benchmark key available to that protected environment. Leave `roblox-test` unchanged for Source and manual runs. A green PR queues the run; it does not approve it. The measurement checks the exact revisions and records a human environment approval before accessing the Roblox key. With no required reviewers, no automatic run is queued. Unconfigured Scaffold consumers, forks, documentation-only changes, and stale revisions do not start an automatic cloud task.
