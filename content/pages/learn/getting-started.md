---
title: Getting started
description: Install Registry and use a typed registration table.
---

## Installation

Download `Registry.rbxm` from the [latest release](https://github.com/Kooraseru-Hub/Registry/releases/latest) and import the ModuleScript into Roblox Studio. Place it in `ReplicatedStorage` for shared use, or `ServerScriptService` for server-only use.

## Register values

Create a ModuleScript named `Registrations` in `ReplicatedStorage`:

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
})
```

The keys are literal lookup paths, not Instance hierarchy paths. The table's inferred type determines which keys are accepted by `Get`.

## Resolve a path

```luau
--!strict
const registry = require("@game/ReplicatedStorage/Registrations")

const result, ok = registry:Get("Game/Settings")
if not ok then
    warn(result)
    return
end

if type(result) == "table" then
    print(result)
end
```

The first result is `unknown`. Always check the success flag before narrowing the result. Registry loads ModuleScripts on lookup, rather than during registration.

See the [API reference](../../reference/) for signatures and caching behavior.
