---
title: "Registry"
description: "Busca tipada e sob demanda de módulos no Roblox Luau."
locale: pt-BR
translationKey: "index"
---

Registry é uma biblioteca pequena para compartilhar valores e ModuleScripts nomeados entre scripts. Sua API pública consiste em `Register` e `Get`. Luau infere os caminhos válidos pelas chaves registradas; os ModuleScripts são carregados quando solicitados.

## Primeiros passos

- [Instalação](./getting-started/installation/)
- [Início rápido](./getting-started/quickstart/)
- [Referência da API](./reference/)
- [Migração](./learn/migration/)

## Quando usar Registry

Use a biblioteca quando vários scripts precisam do mesmo conjunto de dependências ou quando deseja substituir uma implementação sem alterar todos os consumidores. Para um módulo conhecido, uma chamada direta a require é mais simples. Registry não gerencia replicação nem o ciclo de vida dos serviços.
