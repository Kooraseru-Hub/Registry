---
title: "Type safety"
description: "Use inferred path unions and key-dependent return types."
---

## Inferred paths

The exported type `Resolvable<Entries>` is `keyof<Entries>`. The inferred keys of the supplied table form the accepted path type.


```luau
const registry = Registry.Register({
    Count = 42,
    Greeting = "hello",
})

const result, ok = registry:Get("Count")
if ok and type(result) == "number" then
    print(result + 1)
end
```

A broad annotation such as `{[string]: unknown}` widens the key type and sacrifices specific-key autocomplete. Preserve the literal shape where possible.

## Export types

Registry infers return types for ordinary numbers, strings, booleans, tables, functions, threads and buffers from the selected registration key. Known values include `string` in their result type because a missing registration can return an error message. ModuleScript exports and other unclassified types remain `unknown`. For structured module exports, validate the required fields before narrowing, or use a direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) when the [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) is known and its export type is important.

## Static and runtime behavior

Type checking cannot guarantee that the registration still exists or that a [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) loads successfully. Always handle the success flag. Avoid asserting a result to a specific type merely to silence the editor.
