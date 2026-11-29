---
title: "Client and server usage"
description: "Choose the execution context and replication boundary."
---

## Shared code is not shared state

A ModuleScript in ReplicatedStorage can be required by a client and the server. They run separately: a registry object or export cache created on the server is not a shared mutable object on a client.

Keep sensitive server-only modules in ServerScriptService or ServerStorage, and create the corresponding registration on the server. Registering an object does not replicate it or grant access to it.

## Early client startup

ReplicatedFirst is useful for loading-screen bootstrappers. Placing Registry there does not make every dependency replicate sooner. Wait for required Instances outside ReplicatedFirst before constructing the entry table.


```luau
const storage = game:GetService("ReplicatedStorage")
const settings = storage:WaitForChild("Settings")
const Registry = require("@game/ReplicatedFirst/Registry")
const registry = Registry.Register({ Settings = settings })
```


## Boundaries

Use remotes for client/server communication. Registry provides local lookup, not networking, remote authorization or replication.
