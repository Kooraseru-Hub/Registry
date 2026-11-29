---
title: "Registry"
description: "Roblox Luau 向けの型付き遅延モジュール検索。"
locale: ja-JP
translationKey: "index"
---

Registry は名前付きの値や ModuleScript を複数のスクリプトで共有するための小さなライブラリです。公開 API は `Register` と `Get` です。登録したキーから検索パスの型が推論され、ModuleScript は必要になったときに読み込まれます。

## はじめに

- [インストール](./getting-started/installation/)
- [クイックスタート](./getting-started/quickstart/)
- [API リファレンス](./reference/)
- [移行ガイド](./learn/migration/)

## 利用する場面

複数のスクリプトで同じ依存関係を参照したい場合や、実装を差し替えたい場合に Registry が役立ちます。既知のモジュールを一度読み込むだけなら、直接 require する方が簡潔です。Registry はネットワークやライフサイクル管理を提供しません。
