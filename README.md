<div align="center">
  <img src="https://raw.githubusercontent.com/Kooraseru-Hub/Registry/source/content/images/banner.png" alt="Registry">
  <p><strong>Typed module lookup for Roblox Luau</strong></p>
</div>

<div align="center">
  <!-- Sponsor -->
  <a href="https://github.com/sponsors/Kooraseru"><img alt="Sponsor" src="https://shieldcn.dev/badge/sponsor-plz%20im%20broke-d92f45.svg?variant=secondary&amp;color=d92f45&amp;logo=githubsponsors"></a>
  <!-- Stars -->
  <a href="https://github.com/kooraseru-hub/registry"><img alt="Stars" src="https://shieldcn.dev/github/Kooraseru-Hub/Registry/stars.svg?variant=secondary&amp;color=d5a43a&amp;logo=lu%3AStar&amp;label=my+ego+has+been+validated+by"></a>
  <!-- Forks -->
  <a href="https://github.com/Kooraseru-Hub/registry/forks"><img alt="Forks" src="https://shieldcn.dev/github/Kooraseru-Hub/Registry/forks.svg?variant=secondary&amp;color=269653&amp;logo=ri%3APiGitFork&amp;label=stolen+by"></a>
</div>

<div align="center">
  <!-- Download -->
  <a href="https://github.com/Kooraseru-Hub/Registry/releases/latest"><img alt="Download" src="https://shieldcn.dev/badge/download-its%20free-c94c46.svg?variant=secondary&amp;color=c94c46&amp;logo=lu%3ADownload"></a>
  <!-- Creator Store -->
  <a href="https://create.roblox.com/store/asset/83203149398671/Registry"><img alt="Creator Store" src="https://shieldcn.dev/badge/creator%20store-its%20literally%20one%20module-cda74c.svg?variant=secondary&amp;color=cda74c&amp;logo=roblox"></a>
</div>

---

Registry lets scripts share a named set of values and [`ModuleScripts`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript). Register entries once, then look them up from any script that imports the registration. Luau infers the valid paths from the registration keys. [`ModuleScripts`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) load on demand, and successful exports are cached.

## Installation

Choose one installation method:

1. **Creator Store:** add [Registry](https://create.roblox.com/store/asset/83203149398671/Registry) to your inventory and insert it in Studio.
2. **Studio model:** download `Registry.rbxm` from the [latest release](https://github.com/Kooraseru-Hub/Registry/releases/latest). Import the model into Studio and place the resulting `Registry` [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) under [`ReplicatedStorage`](https://create.roblox.com/docs/reference/engine/classes/ReplicatedStorage).
3. **Source:** copy [`source/Registry.luau`](https://github.com/Kooraseru-Hub/Registry/blob/main/source/Registry.luau) (also included in `Registry.zip`) into a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) named `Registry` under [`ReplicatedStorage`](https://create.roblox.com/docs/reference/engine/classes/ReplicatedStorage).

Use [`ReplicatedStorage`](https://create.roblox.com/docs/reference/engine/classes/ReplicatedStorage) for ordinary shared code, or [`ReplicatedFirst`](https://create.roblox.com/docs/reference/engine/classes/ReplicatedFirst) for early client bootstrappers; adjust the [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) path accordingly. Early replication of Registry does not make its registered dependencies replicate earlier. Wait for any dependencies outside [`ReplicatedFirst`](https://create.roblox.com/docs/reference/engine/classes/ReplicatedFirst) when necessary.

> [!IMPORTANT]
> Enable the new Luau type solver under **Workspace > Scripting** > `UseNewLuauTypeSolver` if it is not already enabled. Registry relies on the new solver to infer valid lookup paths.

## Quick start

### 1. Set up your modules

After installing Registry, organize the modules in Studio's **Explorer** as follows.

```text
ReplicatedStorage
├── Registry       (ModuleScript)
├── Settings       (ModuleScript)
└── Registrations  (ModuleScript)
ServerScriptService
└── Example        (Script)
```

Inside `Settings`, return the shared game configuration.

```luau
-- ReplicatedStorage/Settings
--!strict

return {
    RoundDuration = 120,
    MaxPlayers = 8,
}
```

### 2. Register your modules

Inside `Registrations`, import Registry and assign a path to each module you want to expose.

```luau
-- ReplicatedStorage/Registrations
--!strict

const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
})
```

Registration stores the [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) references without executing them. Successful module exports are cached after lookup.

### 3. Retrieve a registered module

Inside `Example`, a [`Script`](https://create.roblox.com/docs/reference/engine/classes/Script) under [`ServerScriptService`](https://create.roblox.com/docs/reference/engine/classes/ServerScriptService), [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) your shared registration and retrieve the settings.

```luau
-- ServerScriptService/Example
--!strict

const registry = require("@game/ReplicatedStorage/Registrations")

const settings, ok = registry:Get("Game/Settings")

if not ok then
    warn(settings)
    return
end

print(settings)
```

Run the experience. The contents of `Settings` should appear in the **Output** window. As you add entries to `Registrations`, Luau infers the available lookup paths.

> [!NOTE]
> `Get` returns an `unknown` value alongside a success flag. Check the success flag and narrow the returned value before accessing its fields.

## Why use Registry?

Use Registry when several scripts need a shared set of named modules. Consumers get autocomplete for registered names, and moving or swapping a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) takes one edit in the registration table. Modules load on first use, and callers can handle a failed load through the success flag.

For a dependency you already know and can load once, keep a direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) in a local binding. It gives Luau the module's export type and avoids doing a lookup on each use.

### Selecting modules at runtime

A shared registration is more useful when the dependency is selected at runtime. For example, register several game-mode modules under stable paths in a shared [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) named `Modes`:

```luau
-- ReplicatedStorage/Modes
--!strict

const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Modes/Classic"] = script.Parent.GameModes.Classic,
    ["Modes/Survival"] = script.Parent.GameModes.Survival,
    ["Modes/Practice"] = script.Parent.GameModes.Practice,
})
```

Each game-mode [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) can export a function with no arguments. In the server's round controller, choose a mode and load only that module.

```luau
-- ServerScriptService/RoundController
--!strict

const Modes = require("@game/ReplicatedStorage/Modes")

const path = if #game:GetService("Players"):GetPlayers() >= 4
    then "Modes/Survival"
    else "Modes/Classic"

const mode, ok = Modes:Get(path)
if not ok then
    warn(mode)
    return
end

if type(mode) == "function" then
    mode()
end
```

The caller chooses a logical path rather than locating a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) in **Explorer**. Luau checks the registered paths, only the selected module loads, and a failed load is returned to the caller. Moving a mode or replacing its implementation changes the registration, not every consumer.

Direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) can implement the same dispatch with a typed table and protected loads. Registry provides that lookup, error handling and caching in one reusable interface.

## Benchmarks

The benchmarks compare direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) and `Registry:Get` for first loads and repeated lookups. Each cell shows median latency per operation.

<div align="center">

<p align="center">
  <img width="49%" src="benchmarks/require-cold-matrix.svg" alt="Direct require first loads">
  <img width="49%" src="benchmarks/require-warm-matrix.svg" alt="Direct require cached lookups">
</p>

<p align="center">
  <img width="49%" src="benchmarks/registry-cold-matrix.svg" alt="Registry first loads">
  <img width="49%" src="benchmarks/registry-warm-matrix.svg" alt="Registry cached lookups">
</p>

</div>

<div align="center">
  <p>Measured 2026-12-03 09:02:21 UTC</p>
  <p>Roblox Open Cloud</p>
  <p>Test place version <code>8</code></p>
  <p>Source commit <code>0b9379c88ad17e9655f7329148e45f561a276205</code></p>
</div>

<details>
<summary>Workloads and measurement details</summary>

Each phase is a 30 × 30 matrix. In the first-load phase, row `r` uses `floor(16 × 1.16^(r − 1))` calls, each to a distinct [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript). Columns combine arithmetic, table writes, or mixed initialization with ten work levels from 0 to 512 steps. Each method receives its own fresh clones for every trial. In the repeated-lookup phase, rows use `floor(256 × 1.33^(r − 1))` calls and columns combine ten registry sizes from 1 to 2,048 modules with sequential access, a shuffle seeded with 42, or a hot subset containing the first eighth of the modules, with a minimum of one. Both methods run an untimed warmup before sampling.

Each cell records four paired trials. Both methods walk the same index sequence, and the order alternates so each method goes first twice. The harness uses `os.clock()` around the full lookup loop, including index traversal and checksum accumulation. Clone setup, registration, warmup, and checksum comparison happen outside the timer. The harness rejects unequal or zero checksums. For each method it divides elapsed seconds by the operation count and takes the median of the four values. Both heatmaps in a phase share a logarithmic color scale.

To reproduce, check out the revision of interest and run **Registry: Benchmark and Build** with Ctrl+Shift+B on Windows. It generates a fresh test place from the checkout and starts a new Studio process. For a revision comparison, use the same machine, Studio version, power settings, and workload. Close competing workloads and repeat both revisions to see how much timings vary between runs. Keep the raw `matrix-samples.csv` alongside the charts so you can recompute each median and inspect the paired trials. Four pairs per cell describe the run. Repeat the experiment before treating small differences as meaningful.


</details>

## More information

<div align="center">
  <!-- Documentation -->
  <a href="https://kooraseru-hub.github.io/Registry/"><img alt="Documentation" src="https://shieldcn.dev/badge/documentation-its%20a%20single%20script%20idfk%20why%20you%20need%20this%20bro-79a9d7.svg?variant=secondary&amp;color=79a9d7&amp;logo=outline"></a>
</div>

<div align="center">
  <!-- Contribute -->
  <a href="CONTRIBUTING.md"><img alt="Contribute" src="https://shieldcn.dev/badge/contribute-plz-9572c9.svg?variant=secondary&amp;color=9572c9&amp;logo=lu%3AHandHelping"></a>
  <!-- License -->
  <a href="LICENSE"><img alt="CC0 1.0 license" src="https://shieldcn.dev/badge/license-CC0%201.0-484f58.svg?variant=secondary&amp;color=484f58&amp;logo=unlicense"></a>
</div>
