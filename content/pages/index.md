---
title: Registry
description: Typed, on-demand ModuleScript lookup for Roblox Luau.
sidebar:
  label: Overview
---

Registry lets Roblox scripts share named values and ModuleScripts through a registration table. Call `Register` once to define valid lookup paths, then import that registry and use `Get` wherever you need a value.

The registry loads ModuleScripts on their first lookup, caches successful exports, and returns ordinary registered values without requiring them.

## Start here

[Getting started](./getting-started/) walks through installation and the first lookup in Studio. [Registrations and editor setup](./configuration/) covers path naming, shared tables, and the editor fixture.

## Migrating from v1

If you used the lifecycle-based API, follow the [migration guide](./learn/migration/) to move to `Register` and `Get`.

## API reference

The [Registry API reference](./reference/) contains the function and method signatures, parameters, return values, and examples.

## Behavior and measurement

Read [lookup results and errors](./learn/lookup-results/) for failure handling and caching, or [tests and benchmarks](./benchmarks/) for the repository's Studio suites.
