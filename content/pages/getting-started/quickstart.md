---
title: "Quickstart"
description: "Create and consume a shared registration."
---

## Create the modules

In `ReplicatedStorage`, create three ModuleScripts: `Registry`, `Settings` and `Registrations`. Install Registry as described in [Installation](../installation/).

Set the contents of Settings:

```luau
--!strict
return {
    RoundDuration = 120,
    MaxPlayers = 8,
}
```

In Registrations, use Registry to expose named entries.

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
    ["Features/Enabled"] = false,
})
```

Registration stores references to ModuleScripts rather than requiring them immediately.

## Consume the registration

Create a LocalScript in StarterPlayerScripts or a Script in ServerScriptService. Require Registrations and look up the theme:

```luau
--!strict
const registry = require("@game/ReplicatedStorage/Registrations")

const theme, ok = registry:Get("UI/Theme")
if not ok then
    warn(theme)
    return
end

if type(theme) == "string" then
    print(theme)
end
```

The second result is the success flag. Check it before using the first result. Its type is `unknown`, so narrow it before accessing fields.

## Verify the lookup

Try a different registered key in Studio's editor. The available keys are inferred from the entry table. If you add a new key to the registration literal, the inferred path union changes accordingly. Removing or dynamically replacing a value can still cause a runtime failure; static inference is not a runtime guarantee.

Next: [Registration](../../guides/registration/) and [Resolving entries](../../guides/resolution/).
