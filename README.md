<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, running on Bun.</strong></p>

English | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase is a community fork of [NocoBase](https://github.com/nocobase/nocobase), the open-source platform for building, running, and evolving business systems with AI. It tracks NocoBase 3 and adapts the workspace, the command-line tool, and the application server to run on the [Bun](https://bun.sh/) runtime.

> [!NOTE]
> BunBase is an independent project. It is not affiliated with, endorsed by, or supported by NocoBase Pte. Ltd. or the Bun project. "NocoBase" and "Bun" are the names of their respective owners and are used here only to describe where this code comes from and what it runs on.

## Why BunBase

- **Bun as the runtime.** Install the workspace with `bun install`, run the CLI with `bun --bun nocobase`, and start the application server directly from its TypeScript sources.
- **The same foundation.** Permissions, workflows, files, and the plugin architecture all come from NocoBase 3 unchanged, so its documentation still applies.
- **Close to upstream.** The fork aims to keep its changes small and to follow NocoBase releases, so fixes and features from the original project keep flowing in.

## Status

Bun support is under active development. Bun 1.4+ is the package manager, with `bun.lock` as the only lockfile, and runs the whole stack: installing the workspace, the CLI (`config`, `db`, `dev`, `build`, `start`), the development tools, the application server on `Bun.serve`, and production deployments (Docker, pm2). CI checks it on every change with a smoke test, the package test suites under Vitest on Bun (except a few listed packages) and every database dialect's integration suite. Node.js 24+ remains the reference runtime and keeps working: the quality checks still run on it. The details are in [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Quick Start

Requires Bun 1.4+ and Git. Windows users should use WSL. These examples use SQLite, so no separate database server is needed.

> [!TIP]
> New to this, or on Windows? The [step-by-step WSL installation guide](./guides/install-wsl.md) walks through everything from installing WSL and Ubuntu to signing in, with a troubleshooting section.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` makes Bun, not the `node` on your `PATH`, run the CLI and the processes it starts, such as Vite and the API server. Install scripts call `node` by name. If your `node` is older than 24 or missing, let Bun answer to that name before installing:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

To check that everything works on Bun, run `bun run bun:smoke` from the repository root: it starts the default template on SQLite and checks health, sign-in, the API, and the realtime WebSocket.

## Documentation

BunBase keeps NocoBase's architecture and APIs, so the [NocoBase documentation](https://docs.nocobase.com/) is the guide for building applications and plugins. Notes specific to Bun live in [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Community and Contributions

- Report problems that only happen on Bun, or with this fork, through [BunBase Issues](https://github.com/pedroisoares/bunbase/issues).
- Report problems that also happen on Node.js upstream, in [NocoBase Issues](https://github.com/nocobase/nocobase/issues), and ask general questions in the [NocoBase forum](https://forum.nocobase.com/).

Contributions are welcome. Before making changes to this repository, read [AGENTS.md](./AGENTS.md) and the development instructions relevant to your change.

## License and Attribution

BunBase is derived from NocoBase, copyright NocoBase Pte. Ltd. The code remains under the [NocoBase License Agreement](./LICENSE.txt), whose Community Edition terms incorporate the [Apache License 2.0](./LICENSE-APACHE.txt). The copyright and intellectual property notices in the code, and the NocoBase statement that the license requires in the application interface, are kept as they are. The BunBase name and logo apply only to this fork's documentation.
