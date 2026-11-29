---
title: "Início rápido"
description: "Crie um registro compartilhado e consulte valores."
locale: pt-BR
translationKey: "getting-started/quickstart"
---

## Registro

Crie três ModuleScripts em ReplicatedStorage: Registry, Settings e Registrations. Settings retorna esta tabela:

```luau
--!strict
return {
    RoundDuration = 120,
    MaxPlayers = 8,
}
```

Em Registrations, registre os valores nomeados.

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
    ["Features/Enabled"] = false,
})
```


## Consulta

Em outro script, importe Registrations e consulte uma chave.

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

O segundo resultado indica sucesso. O primeiro tem tipo unknown; faça o estreitamento do tipo antes de utilizá-lo.
