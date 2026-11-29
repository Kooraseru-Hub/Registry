---
title: Migration guide
description: Migrate from Registry v1 to v2.
---

Registry v2 is a lookup library rather than a lifecycle framework. Migration requires replacing the old registration and retrieval patterns, and moving lifecycle management into your application.

## Registration

Define a single entry table for each registry. Context declarations, category ordering and dependency metadata are no longer part of the Registry API.

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
})
```

## Lookup

Replace global Registry access with an explicit require of your registration ModuleScript.

```luau
const registry = require("@game/ReplicatedStorage/Registrations")

const value, ok = registry:Get("Game/Settings")
if not ok then
    warn(value)
    return
end
```

Handle the success flag independently of the returned value: `false` may itself be a valid registered value.

## Lifecycle management

Registry no longer calls setup, initialization, startup or destruction methods. Application code owns execution order, service dependencies and cleanup. Loading a ModuleScript does not imply that its exported service has been initialized.

## Types and loading

Paths are inferred from the keys of the registration table. Return values remain `unknown`. ModuleScripts are loaded lazily, successful exports are cached, and failed loads return an error and traceback instead of propagating the require failure.

See [Registry](../../reference/) for the complete public API.
