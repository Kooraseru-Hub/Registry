---
title: "Inicio rápido"
description: "Crea un registro compartido y consulta sus valores."
locale: es-ES
translationKey: "getting-started/quickstart"
---

## Registrar

Crea tres ModuleScripts en ReplicatedStorage: Registry, Settings y Registrations. Settings devuelve esta tabla:

```luau
--!strict
return {
    RoundDuration = 120,
    MaxPlayers = 8,
}
```

En Registrations, registra los valores con nombre.

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
    ["Features/Enabled"] = false,
})
```


## Consultar

Desde otro script, importa Registrations y consulta una clave.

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

El segundo resultado indica si la consulta ha tenido éxito. El primero tiene tipo unknown: comprueba su tipo antes de utilizarlo.
