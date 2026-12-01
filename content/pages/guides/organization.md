---
title: "Organizing modules"
description: "Separate physical module locations from public lookup keys."
---

## Shared registrations

A registration [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) is the composition point. It imports the library and defines the logical key for each dependency. Keep its location stable while moving implementation modules underneath it.


```luau
const Registry = require("@game/ReplicatedStorage/Registry")
const services = script.Parent.Services

return Registry.Register({
    ["Services/Inventory"] = services.Inventory,
    ["Services/Matchmaking"] = services.Matchmaking,
})
```


## Multiple registries

Each call to Register creates a separate registry and cache. Use this to separate unrelated subsystems or test fixtures, rather than creating a new registry in each consumer.


```luau
const production = Registry.Register({ Storage = script.Parent.Storage })
const fakeStorage = { Read = function() return {} end }
const testing = Registry.Register({ Storage = fakeStorage })
```


The two registries do not share Registry's own cache. Roblox can still cache the export of a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) required within the same execution environment. Require a shared registration when consumers should refer to the same registry object.
