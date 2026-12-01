---
title: "Usage patterns"
description: "Use Registry where indirection is useful."
---

## Settings and feature flags

Use a small registration module for values read by multiple scripts. Check the success flag even for boolean values.


```luau
const config = Registry.Register({
    ["Features/Inventory"] = false,
    ["Limits/Players"] = 8,
})
const enabled, ok = config:Get("Features/Inventory")
if ok and enabled == true then
    print("Inventory enabled")
end
```


## Services and controllers

Register [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) [`Instances`](https://create.roblox.com/docs/reference/engine/classes/Instance) by stable logical name, then resolve dependencies at the point they are needed. Keep explicit startup and shutdown in a bootstrap module. Loading a service does not imply its initialization function has been called.

## Substitution in tests

Construct a separate registry containing test doubles rather than changing the application's global state. A consumer that accepts a registry object can use either production or test registration.

## Avoid unnecessary lookups

If a module is known statically, a direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) keeps its exported type and is usually clearer. Do not use Registry to conceal circular [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) dependencies or to replace an explicit lifecycle. Prefer local bindings for hot-loop operations.
