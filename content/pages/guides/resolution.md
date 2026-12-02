---
title: "Resolving entries"
description: "Use the success flag and narrow the result."
---

## Look up an exact key


```luau
const value, ok = registry:Get("Round/Enabled")
if ok and type(value) == "boolean" then
    print(value)
end
```

A registered value of `false` is successful. The first result alone cannot distinguish a valid value from an error. The second result is authoritative.

## Understand the return contract

| Situation | First result | Success |
| --- | --- | --- |
| Ordinary value | Registered value | true |
| [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) loads | Its export | true |
| Missing or `nil` entry | Error message | false |
| [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) throws | Error and traceback | false |

The first result is inferred for ordinary registered values, with `string` included for failure messages. Unresolved ModuleScript exports and other unclassified types remain `unknown`. Check the boolean before narrowing or validating the value.

## Retrieve modules deliberately

Resolve a dependency once when the caller needs it repeatedly. Keep the narrowed result in a local binding rather than performing a Registry lookup every frame. Registry does not guarantee an export's shape; the consumer owns that validation.
