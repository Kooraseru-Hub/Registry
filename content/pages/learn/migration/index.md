---
title: "Migration overview"
description: "Choose the guide for each destination version."
---

Registry has had two major API redesigns. Follow the transitions in order when upgrading from an older version, or use the final v2 contract directly when rewriting the application's composition layer.

| Destination | Starting point | Changes |
| --- | --- | --- |
| [1.0.0](./1.0.0/) | Initial release | Context-specific registries |
| [1.1.0](./1.1.0/) | 1.0.0 | Hierarchical paths, singleton API and lifecycle |
| [2.0.0](./2.0.0/) | 1.1.0 | Typed entry tables and lazy lookup |

## Before upgrading

Keep a copy of the original release, identify the registration modules and locate every lifecycle, alias and lookup call. Update those callers together with the library. The guides describe historical APIs for migration only; the [current reference](../../reference/) is authoritative for v2.

## Compatibility

A migration guide is associated with each destination release. A release without breaking changes should explicitly state that no migration is required. Check the [release notes](../../release-notes/) for the corresponding version.
