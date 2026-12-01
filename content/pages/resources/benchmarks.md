---
title: "Benchmarks"
description: "Interpret and reproduce the Registry benchmark matrices."
---

## What is measured?

The [repo README](https://github.com/Kooraseru-Hub/Registry) displays the current generated charts. First-load and repeated-lookup phases compare direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) with Registry:Get on equivalent workloads. Each cell reports median latency per operation rather than total startup time.

## Methodology

Each phase is a 30 × 30 workload matrix. First-load rows vary the number of distinct [`ModuleScripts`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript); columns combine arithmetic, table writes and mixed initialization at different work levels. Repeated-lookup rows vary the call count; columns combine registry size and sequential, shuffled or hot-subset access.

Each cell uses four paired trials with alternating method order, equal index sequences and checksum verification. Registration, clone setup and warmup are outside the timed loop. The reported median uses elapsed time divided by operation count; charts within a phase share a logarithmic scale.

## Reproduce and compare

Check out the revision and run the benchmark task in the [benchmark harness](https://github.com/Kooraseru-Hub/Registry/tree/source/tests/registry/benchmarks). Use the same Studio version, hardware, power configuration and workload for comparisons. Preserve raw samples and repeat experiments; small differences from four trials are not conclusive.

## Interpretation

Registry adds indirection to a native module lookup. A cached Registry result may avoid invoking [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) again, but the useful question is whether the organization and lazy loading justify the lookup cost in your application. Benchmark data does not establish performance for every workload.
