# Registry benchmarks

Run the matrix and generate a README preview from MSYS2, Git Bash, or WSL:

~~~bash
node dependencies/packages/checks/testSuites/run.cjs registry --benchmark
~~~

The benchmark writes charts, raw samples, and measurement metadata under build/artifacts/benchmarks. Studio runs paired trials with identical workloads. The benchmark alternates method order and excludes fixture setup, registration, warmup, and checksum validation from the timed loops.

## Private Open Cloud benchmark setup

> [!IMPORTANT]
> The public demonstration is not the benchmark place. Create a separate private Baseplate experience in Roblox Studio. Publish it privately, grant the existing organization Open Cloud key access to the new universe/place (read, place publishing, Luau execution sessions), then run [Publish](https://github.com/Kooraseru-Hub/Registry/actions/workflows/publish.yml) on `source` with target `benchmark` and the new universe/root place IDs. The workflow verifies private visibility and root identity, persists `state/roblox/benchmark.json`, measures and attaches the results. Subsequent source pushes automatically compare the paths in `config/benchmarks.json` against the last published measurement.

Roblox does not expose a documented Open Cloud create-experience/place operation, so initial Studio creation is a manual prerequisite. Do not supply a session cookie to CI.
