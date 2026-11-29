---
title: "Registration"
description: "Design a typed entry table."
---

## Entry types

`Register(entries)` accepts a table of named values. Strings, numbers, booleans, tables and Instances can be entries. ModuleScript Instances are special: Registry calls `require` when they are retrieved. Other Instances are returned directly.


```luau
const registry = Registry.Register({
    ["Round/Duration"] = 120,
    ["Round/Enabled"] = false,
    ["Round/Rules"] = script.Parent.Rules,
    ["Round/Folder"] = script.Parent,
})
```


## Choose keys deliberately

A path such as `Round/Rules` is a literal table key. Slashes are a naming convention, not a filesystem or Instance traversal operation. Registry does not normalize paths, expand aliases or search descendants.

## Ownership and mutation

The returned registry object is frozen. The supplied table is retained, not copied or frozen; its owner can replace an existing entry or remove it by assigning nil. This also means that modifying entries affects every consumer of that registry in the same execution environment. Prefer a stable registration table and document intentional substitutions.

The exported type derives its path union at compile time. Runtime mutation does not add new types to that union.
