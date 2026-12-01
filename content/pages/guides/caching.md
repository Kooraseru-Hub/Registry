---
title: "Caching and lazy loading"
description: "Understand when Registry and Roblox cache exports."
---

## First lookup

Registration does not call [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require). The first lookup of a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) loads it through [`xpcall`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#xpcall) and caches the successful export by path and [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) identity. A subsequent lookup of the same path and [`Instance`](https://create.roblox.com/docs/reference/engine/classes/Instance) uses that cached export.

## Replacing a registration


```luau
const entries = { Settings = script.Parent.Settings }
const registry = Registry.Register(entries)
const first, firstOk = registry:Get("Settings")
entries.Settings = script.Parent.AlternativeSettings
const second, secondOk = registry:Get("Settings")
```


When the [`Instance`](https://create.roblox.com/docs/reference/engine/classes/Instance) changes, Registry discards the stale entry on the next lookup. It only caches a completed module load if the registered value still points to the loaded [`Instance`](https://create.roblox.com/docs/reference/engine/classes/Instance). If the path disappears, its cache entry is removed on lookup.

## Roblox's [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) cache

Registry's cache is separate from Roblox's own [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) cache. Changing a registration does not force Roblox to re-execute a previously required [`Instance`](https://create.roblox.com/docs/reference/engine/classes/Instance). Two registry objects can obtain the same underlying [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) export in one execution environment.

Ordinary values are read from the entry table directly. Registry does not clone returned tables, and the caller can observe mutations to a shared export.
