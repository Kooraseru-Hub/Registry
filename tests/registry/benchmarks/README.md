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

The workflow verifies private visibility and root identity, rejects the demonstration's IDs, persists `state/roblox/benchmark.json`, measures and attaches the results. The first source push after configuration measures automatically. Subsequent pushes compare the Git tree of `source/` and the configured benchmark destination and methodology against the last published measurement and the verified persistent cache. Unchanged inputs skip the Windows measurement job. Successful new measurements are stored in Drive before publication, so an interrupted DevForum update does not require repeating them. Increment `methodology` in `config/benchmarks.json` when changing how benchmarks are measured or deliberately invalidating cached results. You do not need to provide the IDs again.

Roblox does not expose a documented Open Cloud create-experience/place operation. Initial creation is a one-time manual prerequisite; no Roblox session cookie, additional service, or passkey is needed by CI.

See Roblox's [publishing guide](https://create.roblox.com/docs/production/publishing/publish-games-and-places), [ID reference](https://create.roblox.com/docs/cloud/guides/experience-icons-and-thumbnails), and [API key documentation](https://create.roblox.com/docs/cloud/auth/api-keys).
