---
title: "Registry"
description: "Búsqueda diferida y tipada de módulos en Roblox Luau."
locale: es-ES
translationKey: "index"
---

Registry es una biblioteca pequeña para compartir valores y ModuleScripts con nombre entre scripts. Su API pública consta de `Register` y `Get`. Luau infiere las rutas válidas a partir de las claves registradas y los ModuleScripts se cargan cuando se solicitan.

## Primeros pasos

- [Instalación](./getting-started/installation/)
- [Inicio rápido](./getting-started/quickstart/)
- [Referencia de API](./reference/)
- [Migración](./learn/migration/)

## Cuándo utilizar Registry

Resulta útil cuando varios scripts necesitan un conjunto común de dependencias o cuando se desea sustituir una implementación sin modificar todos los consumidores. Para un módulo conocido, require directamente suele ser más sencillo. Registry no administra la replicación ni el ciclo de vida de los servicios.
