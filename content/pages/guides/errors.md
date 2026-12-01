---
title: "Error handling"
description: "Handle missing paths and protected module loads."
---

## Missing registrations

A missing path returns a descriptive error and false. A path might be valid in the inferred type but absent at runtime if the original entry table is mutated. Values of `nil` are treated as missing.

## Module loading errors

Registry wraps [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) calls in [`xpcall`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#xpcall). A failed [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) returns an error string with the available traceback; Registry does not cache the failed result.


```luau
const result, ok = registry:Get("Services/Inventory")
if not ok then
    warn(result)
    return
end

if type(result) ~= "table" then
    warn("Inventory did not export a table")
    return
end
```


Roblox may itself retain failure state for a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript); a subsequent lookup is not a promise that a failed module will execute again. Correct the underlying module or use an appropriate fresh [`Instance`](https://create.roblox.com/docs/reference/engine/classes/Instance) in tests.

## Application policy

A caller can log an optional dependency failure, disable a feature, or stop startup when a required service is absent. Registry leaves that decision to the application. It does not provide an error journal, retry scheduler or fallback service.
