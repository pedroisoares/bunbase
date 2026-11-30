<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>运行在 Bun 上的 NocoBase 3。</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | 简体中文 | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase 是 [NocoBase](https://github.com/nocobase/nocobase) 的社区分支。NocoBase 是借助 AI 构建、运行和演进业务系统的开源平台。BunBase 跟随 NocoBase 3，并对工作区、命令行工具和应用服务器进行了适配，使其运行在 [Bun](https://bun.sh/) 运行时上。

> [!NOTE]
> BunBase 是一个独立项目，与 NocoBase Pte. Ltd. 及 Bun 项目没有隶属关系，也未获得其认可或维护。“NocoBase”和“Bun”是其各自所有者的名称，此处仅用于说明这些代码的来源及其运行环境。

## 为什么选择 BunBase

- **以 Bun 作为运行时。** 使用 `bun install` 安装工作区，使用 `bun --bun nocobase` 运行 CLI，并直接从 TypeScript 源码启动应用服务器。
- **相同的基础。** 权限、工作流、文件和插件架构均原样来自 NocoBase 3，因此其文档依然适用。
- **紧跟上游。** 本分支尽量保持改动精简并跟进 NocoBase 的版本发布，让原项目的修复和新功能持续同步进来。

## 状态

Bun 支持仍在积极开发中。Bun 1.4+ 是包管理器，`bun.lock` 是唯一的锁文件，并且可以运行整个技术栈：工作区安装、CLI（`config`、`db`、`dev`、`build`、`start`）、开发工具、基于 `Bun.serve` 的应用服务器以及生产部署（Docker、pm2）。CI 在每次变更时通过冒烟测试、在 Bun 上用 Vitest 运行的各包测试套件（少数列出的包除外）以及每种数据库方言的集成测试套件进行检查。Node.js 24+ 仍是参考运行时并继续可用：质量检查仍在其上运行。详情见 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)。

## 快速开始

需要 Bun 1.4+ 和 Git。Windows 用户请使用 WSL。以下示例使用 SQLite，无需单独的数据库服务器。

> [!TIP]
> 刚开始接触，或者在用 Windows？[WSL 分步安装指南](./guides/install-wsl.md)（英文，另有[葡萄牙语版](./guides/install-wsl.pt-BR.md)）从安装 WSL 和 Ubuntu 一直讲到首次登录，并附有故障排查一节。

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` 让 Bun（而不是 `PATH` 中的 `node`）运行 CLI 及其启动的进程，例如 Vite 和 API 服务器。 安装脚本会按名称调用 `node`。如果你的 `node` 低于 24 版本或不存在，请在安装前让 Bun 以这个名称运行：

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

要确认一切在 Bun 上正常运行，请在仓库根目录执行 `bun run bun:smoke`：它会用 SQLite 启动默认模板，并检查健康状态、登录、API 和实时 WebSocket。

## 文档

BunBase 保留了 NocoBase 的架构和 API，因此构建应用和插件请参考 [NocoBase 文档](https://docs.nocobase.com/)。Bun 相关的说明见 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)。

## 社区与贡献

- 仅在 Bun 上或本分支中出现的问题，请在 [BunBase Issues](https://github.com/pedroisoares/bunbase/issues) 中反馈。
- 在上游 Node.js 环境中同样出现的问题，请在 [NocoBase Issues](https://github.com/nocobase/nocobase/issues) 中反馈；一般性问题可在 [NocoBase 论坛](https://forum.nocobase.com/) 提问。

欢迎贡献。修改本仓库之前，请先阅读 [AGENTS.md](./AGENTS.md) 以及与你的改动相关的开发说明。

## 许可与署名

BunBase 源自 NocoBase，版权归 NocoBase Pte. Ltd. 所有。代码仍遵循 [NocoBase 许可协议](./LICENSE.txt)，其社区版条款纳入了 [Apache License 2.0](./LICENSE-APACHE.txt)。代码中的版权和知识产权声明，以及许可协议要求在应用界面中保留的 NocoBase 声明，均保持原样。BunBase 的名称和标志仅用于本分支的文档。
