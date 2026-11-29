---
title: "Caching and lazy loading"
description: "Understand when Registry and Roblox cache exports."
---

## First lookup

Registration does not call require. The first lookup of a ModuleScript loads it through xpcall and caches the successful export by path and ModuleScript identity. A subsequent lookup of the same path and Instance uses that cached export.

## Replacing a registration


```luau
const entries = { Settings = script.Parent.Settings }
const registry = Registry.Register(entries)
const first, firstOk = registry:Get("Settings")
entries.Settings = script.Parent.AlternativeSettings
const second, secondOk = registry:Get("Settings")
```


When the Instance changes, Registry discards the stale entry on the next lookup. It only caches a completed module load if the registered value still points to the loaded Instance. If the path disappears, its cache entry is removed on lookup.

## Roblox's require cache

Registry's cache is separate from Roblox's own ModuleScript cache. Changing a registration does not force Roblox to re-execute a previously required Instance. Two registry objects can obtain the same underlying ModuleScript export in one execution environment.

Ordinary values are read from the entry table directly. Registry does not clone returned tables, and the caller can observe mutations to a shared export.
