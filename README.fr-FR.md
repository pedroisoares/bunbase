<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, propulsé par Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | Français | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase est un fork communautaire de [NocoBase](https://github.com/nocobase/nocobase), la plateforme open source pour créer, exploiter et faire évoluer des systèmes métier avec l’IA. Il suit NocoBase 3 et adapte le workspace, l’outil en ligne de commande et le serveur d’application pour fonctionner sur le runtime [Bun](https://bun.sh/).

> [!NOTE]
> BunBase est un projet indépendant. Il n’est ni affilié, ni approuvé, ni maintenu par NocoBase Pte. Ltd. ou par le projet Bun. « NocoBase » et « Bun » sont les noms de leurs propriétaires respectifs et ne sont utilisés ici que pour indiquer d’où vient ce code et sur quoi il s’exécute.

## Pourquoi BunBase

- **Bun comme runtime.** Installez le workspace avec `bun install`, lancez la CLI avec `bun --bun nocobase` et démarrez le serveur d’application directement depuis ses sources TypeScript.
- **Les mêmes fondations.** Les permissions, les workflows, les fichiers et l’architecture de plugins viennent de NocoBase 3 sans modification, sa documentation reste donc valable.
- **Proche de l’upstream.** Le fork cherche à garder ses modifications réduites et à suivre les versions de NocoBase, pour que les correctifs et fonctionnalités du projet d’origine continuent d’arriver.

## État

La prise en charge de Bun est en développement actif. Bun 1.4+ est le gestionnaire de paquets, avec `bun.lock` comme seul lockfile, et exécute toute la pile : l'installation du workspace, la CLI (`config`, `db`, `dev`, `build`, `start`), les outils de développement, le serveur d'application sur `Bun.serve` et les déploiements en production (Docker, pm2). La CI le vérifie à chaque modification avec un test de fumée, les suites de tests des paquets sous Vitest sur Bun (sauf quelques paquets listés) et la suite d'intégration de chaque dialecte de base de données. Node.js 24+ reste le runtime de référence et continue de fonctionner : les contrôles qualité s'exécutent toujours dessus. Les détails sont dans [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Démarrage rapide

Nécessite Bun 1.4+ et Git. Sous Windows, utilisez WSL. Ces exemples utilisent SQLite, aucun serveur de base de données séparé n’est donc nécessaire.

> [!TIP]
> Vous débutez ou vous êtes sous Windows ? Le [guide d'installation pas à pas sous WSL](./guides/install-wsl.md) (en anglais, également [en portugais](./guides/install-wsl.pt-BR.md)) couvre tout, de l'installation de WSL et d'Ubuntu jusqu'à la première connexion, avec une section de dépannage.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` fait exécuter la CLI et les processus qu’elle lance, comme Vite et le serveur d’API, par Bun plutôt que par le `node` de votre `PATH`. Les scripts d’installation appellent `node` par son nom. Si votre `node` est antérieur à la version 24 ou absent, laissez Bun répondre à ce nom avant l’installation :

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Pour vérifier que tout fonctionne sous Bun, lancez `bun run bun:smoke` à la racine du dépôt : il démarre le modèle par défaut sur SQLite et vérifie l’état de santé, la connexion, l’API et le WebSocket temps réel.

## Documentation

BunBase conserve l’architecture et les API de NocoBase : la [documentation de NocoBase](https://docs.nocobase.com/) reste le guide pour créer des applications et des plugins. Les notes propres à Bun se trouvent dans [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Communauté et contributions

- Signalez les problèmes qui n’apparaissent que sous Bun, ou dans ce fork, dans les [Issues de BunBase](https://github.com/pedroisoares/bunbase/issues).
- Signalez les problèmes qui apparaissent aussi sous Node.js en amont dans les [Issues de NocoBase](https://github.com/nocobase/nocobase/issues), et posez vos questions générales sur le [forum NocoBase](https://forum.nocobase.com/).

Les contributions sont les bienvenues. Avant de modifier ce dépôt, lisez [AGENTS.md](./AGENTS.md) et les instructions de développement liées à votre modification.

## Licence et attribution

BunBase est dérivé de NocoBase, copyright NocoBase Pte. Ltd. Le code reste sous le [Contrat de licence NocoBase](./LICENSE.txt), dont les conditions de la Community Edition intègrent l’[Apache License 2.0](./LICENSE-APACHE.txt). Les mentions de copyright et de propriété intellectuelle dans le code, ainsi que la mention NocoBase que la licence exige dans l’interface de l’application, sont conservées telles quelles. Le nom et le logo BunBase s’appliquent uniquement à la documentation de ce fork.
