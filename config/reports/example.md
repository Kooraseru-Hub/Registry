<div align="center">
  <h1>Publication execution report</h1>
</div>

<div align="center">
  <img alt="oh no: execution failed" src="https://shieldcn.dev/badge/oh%20no-execution%20failed.svg?variant=secondary&#38;logo=lu%3AX&#38;labelColor=000000&#38;gradient=ff416c%2C%20ff4b2b">
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595"><img alt="github: the logs" src="https://shieldcn.dev/badge/github-the%20logs.svg?variant=secondary&#38;logo=github&#38;labelColor=000000&#38;gradient=00c6ff%2C%207c4dff"></a>
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595#artifacts"><img alt="artifacts: 0" src="https://shieldcn.dev/badge/artifacts-0.svg?variant=secondary&#38;logo=lu%3APackage&#38;labelColor=000000&#38;gradient=bc4e9c%2C%207c4dff"></a>
</div>

---

> [!NOTE]
> Illustrative report (not a live publication result).
> Source: [`049b79276537`](https://github.com/Kooraseru-Hub/Registry/commit/049b79276537a64c40440ba4707e6670ef57dc6c)

## what needs attention

> [!WARNING]
> **Roblox / configure experience: reconcile experience metadata (REQUEST&#95;REJECTED)**
>
> Check the failed operation and provider response before retrying. Metadata rejection is not evidence of a bad API key or missing content ratings.
> Roblox response: **HTTP 400** (`displayName,description`).
> Provider details will appear here when supplied.
> Open the experience overview, check the rejected metadata against the authored name/description, and correct the invalid fields. Retry `Publish → experience` after the correction.

<div align="center">
  <a href="https://create.roblox.com/dashboard/creations/experiences/10271273607/overview"><img alt="experience: fix it" src="https://shieldcn.dev/badge/experience-fix%20it.svg?variant=secondary&#38;logo=roblox&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></a> <a href="https://github.com/Kooraseru-Hub/Registry/actions/workflows/publish.yml"><img alt="publish: try again" src="https://shieldcn.dev/badge/publish-try%20again.svg?variant=secondary&#38;logo=githubactions&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></a>
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595/job/142378404208"><img alt="logs: go look" src="https://shieldcn.dev/badge/logs-go%20look.svg?variant=secondary&#38;logo=githubactions&#38;labelColor=000000&#38;gradient=ff416c%2C%20ff4b2b"></a>
</div>

> [!WARNING]
> **where tf to publish**
>
> There is no destination for the automatically generated benchmark place. Publish an empty private experience once so CI knows where to put it. Never use the public demonstration.
>
> 1. Open Roblox Studio and create a new Baseplate.
> 2. Select File > Publish to Roblox (or Publish As > Create new experience). Select the organization in the Creator field, not your personal account.
> 3. Name the experience and publish it. Keep it private.
> 4. Open Creator Dashboard under the same group. Copy the Universe ID from the experience tile menu. Open Places and copy the start place ID from its configuration URL.
> 5. Check that the existing Open Cloud API key can read the new experience, publish place versions, and run Luau execution sessions. If the key is restricted to specific experiences, add this one.
> 6. Set `destination.universeId` and `destination.placeId` in `config/benchmarks.json` as strings and merge the change to the source branch. CI will automatically publish the benchmark place, run the measurements and update the results.

<div align="center">
  <a href="https://create.roblox.com/dashboard/creations"><img alt="creator dashboard: find your game" src="https://shieldcn.dev/badge/creator%20dashboard-find%20your%20game.svg?variant=secondary&#38;logo=roblox&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></a> <a href="https://github.com/Kooraseru-Hub/Registry/blob/source/tests/registry/benchmarks/README.md"><img alt="how to bench Mark" src="https://shieldcn.dev/badge/how%20to%20bench%20Mark.svg?variant=secondary&#38;logo=speedtest&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></a> <a href="https://github.com/Kooraseru-Hub/Registry/edit/source/config/benchmarks.json"><img alt="config: tell me where to publish" src="https://shieldcn.dev/badge/config-tell%20me%20where%20to%20publish.svg?variant=secondary&#38;logo=github&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></a>
</div>

## execution

<div align="center">
<table align="center">
<thead>
  <tr><th align="center">Job</th><th align="center">Status</th><th align="center">Details</th><th align="center">Logs</th></tr>
</thead>
<tbody>
  <tr><td align="left">Validate / code review</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">–</td><td align="center">–</td></tr>
  <tr><td align="left">Build / documentation</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">–</td><td align="center">–</td></tr>
  <tr><td align="left">CI required</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">–</td><td align="center">–</td></tr>
  <tr><td align="left">Roblox / configure experience</td><td align="center"><img alt="oh no" src="https://shieldcn.dev/badge/oh%20no.svg?variant=secondary&#38;logo=lu%3AX&#38;labelColor=000000&#38;gradient=ff416c%2C%20ff4b2b"></td><td align="left">reconcile experience metadata</td><td align="center"><div align="center">
  <a href="https://github.com/Kooraseru-Hub/Registry/actions/runs/46569883595/job/142378404208"><img alt="logs: go look" src="https://shieldcn.dev/badge/logs-go%20look.svg?variant=secondary&#38;logo=githubactions&#38;labelColor=000000&#38;gradient=ff416c%2C%20ff4b2b"></a>
</div></td></tr>
  <tr><td align="left">Roblox / publish model</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">–</td><td align="center">–</td></tr>
  <tr><td align="left">Benchmark / measure</td><td align="center"><img alt="yo bro" src="https://shieldcn.dev/badge/yo%20bro.svg?variant=secondary&#38;logo=lu%3ATriangleAlert&#38;labelColor=000000&#38;gradient=ff9a44%2C%20ffd166"></td><td align="left">private benchmark setup required</td><td align="center">–</td></tr>
  <tr><td align="left">DevForum / topic</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">topic unchanged; 0 uploaded, 14 reused</td><td align="center">–</td></tr>
  <tr><td align="left">DevForum / posts</td><td align="center"><img alt="all good" src="https://shieldcn.dev/badge/all%20good.svg?variant=secondary&#38;logo=lu%3ACheck&#38;labelColor=000000&#38;gradient=00b09b%2C%2096c93d"></td><td align="left">no release posts to reconcile</td><td align="center">–</td></tr>
</tbody>
</table>
</div>

## code review

<div align="center">
<table align="center">
<thead>
  <tr><th align="center">Check</th><th align="center">Errors</th><th align="center">Warnings</th><th align="center">Info</th></tr>
</thead>
<tbody>
  <tr><td align="left">code review</td><td align="center">0</td><td align="center">0</td><td align="center">0</td></tr>
  <tr><td align="left">rules audit</td><td align="center">0</td><td align="center">0</td><td align="center">0</td></tr>
</tbody>
</table>
</div>


> [!NOTE]
> Topic and native artwork matched the desired content. No post edit or upload was performed.
