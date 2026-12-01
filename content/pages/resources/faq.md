---
title: "Frequently asked questions"
description: "Answers to common Registry questions."
---

## Does Registry prevent circular dependencies?

No. Lazy lookup can defer a [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require), but mutually dependent modules can still cause a circular [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) or initialization problem. Design an explicit dependency boundary.

## Does Registry return typed module exports?

No. Keys are inferred; values are `unknown`. Use direct [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) when you need the module's inferred exported type, or validate the resolved value before use.

## Can I register non-module values?

Yes. Ordinary values are returned unchanged. Nil is considered missing, and false is a valid value.

## Does Registry start services automatically?

No. Version 2 has no lifecycle system. Startup, shutdown, dependency ordering and error policy belong to the application.

## Is a registry shared between client and server?

No. [`ModuleScript`](https://create.roblox.com/docs/reference/engine/classes/ModuleScript) execution and mutable state are separate. Use Roblox replication and remotes for cross-context communication.

## Why not use [`require`](https://create.roblox.com/docs/reference/engine/globals/LuaGlobals#require) directly?

Use it directly when you know the module. Registry is useful when callers share a named registration table or when controlled substitution is valuable.
