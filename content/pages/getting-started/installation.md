---
title: "Installation"
description: "Install Registry in Roblox Studio."
---

## Download the library

Download `Registry.rbxm` from the [latest GitHub release](https://github.com/Kooraseru-Hub/Registry/releases/latest) and import it into Studio. Alternatively, download `Registry.zip` or copy [the Luau source](https://github.com/Kooraseru-Hub/Registry/blob/source/source/Registry.luau) into a ModuleScript named `Registry`.

Alternatively, add [Registry from the Creator Store](https://create.roblox.com/store/asset/83203149398671/Registry) to your inventory and insert the model in Studio. The listing is configured to receive updates from accepted source changes; check the listing's moderation and version status.

## Choose the module location

For ordinary shared code, place Registry in `ReplicatedStorage`. Use `ReplicatedFirst` when the registry itself must be available to an early client bootstrapper, or `ServerScriptService` when the entire application is server-only. Adjust the require path to match the chosen location.

## Configure Luau

Enable the new Luau type solver in Studio's Workspace scripting properties if it is not already enabled. Registry relies on generic key inference to determine valid lookup paths.


```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")
const registry = Registry.Register({
    Greeting = "hello",
})
print(registry:Get("Greeting"))
```


If Studio reports an unresolved require, verify the ModuleScript name and the path in Explorer. Continue with the [quickstart](../quickstart/).
