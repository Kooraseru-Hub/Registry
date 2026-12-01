---
title: "Registry"
description: "Typed, lazy module lookup for Roblox Luau."
---

Registry is a small [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) library for sharing named values and modules. Its public API consists of `Register` and `Get`. Registration keys determine the paths that Luau can suggest and type-check; [`ModuleScripts`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) are loaded only when requested.

## Start using Registry

- [Installation](./getting-started/installation/) – choose an installation method and configure Studio.
- [Quickstart](./getting-started/quickstart/) – build a working registration and consume it from another script.
- [Registration](./guides/registration/) – understand the entry table and its ownership.
- [Type safety](./guides/types/) – understand inferred keys and why values remain `unknown`.

## When to use Registry

Registry is useful when several scripts depend on a common set of named modules or settings, or when you want to substitute dependencies without editing each consumer. A direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) is still the simplest way to access a module whose identity and exported type are already known. Registry does not replace Roblox's replication system, dependency ordering or application startup.

## Explore the API

The [API reference](./reference/) documents the two operations, their types and return values. For projects using Registry v1, the [migration guides](./learn/migration/) explain each historical API transition. The [release notes](./release-notes/) list the changes to the library.
