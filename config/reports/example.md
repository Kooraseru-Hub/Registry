<div align="center">
  <h2>Action summary</h2>
  <p><strong>Registry publication</strong></p>
</div>

<div align="center">
  <img alt="status: failed" src="https://shieldcn.dev/badge/status-failed-cf303b.svg?variant=secondary&#38;color=cf303b&#38;logo=lu%3AX">
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595"><img alt="actions: what happened" src="https://shieldcn.dev/badge/actions-what%20happened-6c83e8.svg?variant=secondary&#38;color=6c83e8&#38;logo=githubactions"></a>
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595#artifacts"><img alt="artifacts: the evidence" src="https://shieldcn.dev/badge/artifacts-the%20evidence-ae76c8.svg?variant=secondary&#38;color=ae76c8&#38;logo=lu%3APackage"></a>
</div>

---

> [!NOTE]
> Layout example (not a live publication result).
> Source: [`049b79276537`](https://github.com/Kooraseru-Hub/Registry/commit/049b79276537a64c40440ba4707e6670ef57dc6c)

## Execution

<div align="center">
<table align="center">
<thead>
  <tr><th align="center">Job</th><th align="center">Status</th><th align="center">Details</th></tr>
</thead>
<tbody>
  <tr><td align="left">Validate / code review</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">–</td></tr>
  <tr><td align="left">Build / documentation</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">–</td></tr>
  <tr><td align="left">CI required</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">–</td></tr>
  <tr><td align="left">Roblox / configure experience</td><td align="center"><img alt="status: failed" src="https://shieldcn.dev/badge/status-failed-cf303b.svg?variant=secondary&#38;color=cf303b&#38;logo=lu%3AX"></td><td align="left">reconcile experience metadata</td></tr>
  <tr><td align="left">Roblox / publish model</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">–</td></tr>
  <tr><td align="left">Benchmark / measure</td><td align="center"><img alt="status: setup required" src="https://shieldcn.dev/badge/status-setup%20required-da972f.svg?variant=secondary&#38;color=da972f&#38;logo=lu%3ATriangleAlert"></td><td align="left">private benchmark setup required</td></tr>
  <tr><td align="left">DevForum / topic</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">topic unchanged; 0 uploaded, 14 reused</td></tr>
  <tr><td align="left">DevForum / posts</td><td align="center"><img alt="status: passed" src="https://shieldcn.dev/badge/status-passed-29974b.svg?variant=secondary&#38;color=29974b&#38;logo=lu%3ACheck"></td><td align="left">no release posts to reconcile</td></tr>
</tbody>
</table>
</div>

## Required actions

> [!WARNING]
> **Roblox / configure experience: reconcile experience metadata (REQUEST&#95;REJECTED)**
>
> Check the failed operation and provider response before retrying. Metadata rejection is not evidence of a bad API key or missing content ratings.
> Roblox response: **HTTP 400** (`displayName,description`).
> Provider details will appear here when supplied.
> Open the experience overview, check the rejected metadata against the authored name/description, and correct the invalid fields. Retry `Publish → experience` after the correction.

<div align="center">
  <a href="https://create.roblox.com/dashboard/creations/experiences/10271273607/overview"><img alt="experience: fix it" src="https://shieldcn.dev/badge/experience-fix%20it-d94b35.svg?variant=secondary&#38;color=d94b35&#38;logo=roblox"></a> <a href="https://github.com/Kooraseru-Hub/Registry/actions/workflows/publish.yml"><img alt="publish: try again" src="https://shieldcn.dev/badge/publish-try%20again-bd5272.svg?variant=secondary&#38;color=bd5272&#38;logo=githubactions"></a>
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595/job/142378404208"><img alt="logs: what happened" src="https://shieldcn.dev/badge/logs-what%20happened-d97048.svg?variant=secondary&#38;color=d97048&#38;logo=githubactions"></a>
</div>

> [!WARNING]
> **where tf to publish**
>
> There is no destination for the automatically generated benchmark place. Publish an empty private experience once so CI knows where to put it. Never use the public demonstration.
>
> 1. Open Roblox Studio and create a new Baseplate.
> 2. Select File > Publish to Roblox (or Publish As > Create new experience). Select the organization in the Creator field, not your personal account.
> 3. Name the experience and publish it. Keep it private.
> 4. Open the [Creator Dashboard](https://create.roblox.com/dashboard/creations) under the same group. Copy the Universe ID from the experience tile menu. Open Places and copy the start place ID from its configuration URL.
> 5. Check that the existing Open Cloud API key can read the new experience, publish place versions, and run Luau execution sessions. If the key is restricted to specific experiences, add this one.
> 6. Set `destination.universeId` and `destination.placeId` in [`config/benchmarks.json`](https://github.com/Kooraseru-Hub/Registry/edit/source/config/benchmarks.json) as strings and merge the change to the source branch. CI will automatically publish the benchmark place, run the measurements and update the results.

## Code review

<div align="center">
<table align="center">
<thead>
  <tr><th align="center">Check</th><th align="center">Errors</th><th align="center">Warnings</th><th align="center">Info</th></tr>
</thead>
<tbody>
  <tr><td align="left">Code review</td><td align="center">0</td><td align="center">0</td><td align="center">0</td></tr>
  <tr><td align="left">Rules audit</td><td align="center">0</td><td align="center">0</td><td align="center">0</td></tr>
</tbody>
</table>
</div>


> [!NOTE]
> Topic and native artwork matched the desired content. No post edit or upload was performed.
