---
title: "クイックスタート"
description: "登録テーブルを作成して値を取得します。"
locale: ja-JP
translationKey: "getting-started/quickstart"
---

## 登録

ReplicatedStorage に Registry、Settings、Registrations という三つの ModuleScript を作成します。Settings は次のテーブルを返します。

```luau
--!strict
return {
    RoundDuration = 120,
    MaxPlayers = 8,
}
```

Registrations では名前付きの値を登録します。

```luau
--!strict
const Registry = require("@game/ReplicatedStorage/Registry")

return Registry.Register({
    ["Game/Settings"] = script.Parent.Settings,
    ["UI/Theme"] = "dark",
    ["Features/Enabled"] = false,
})
```


## 取得

別のスクリプトで Registrations を読み込み、キーを指定します。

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

二番目の戻り値は成功フラグです。最初の戻り値の型は unknown なので、使用する前に型を絞り込みます。
