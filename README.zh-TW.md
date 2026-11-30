<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>執行在 Bun 上的 NocoBase 3。</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | 繁體中文 | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase 是 [NocoBase](https://github.com/nocobase/nocobase) 的社群分支。NocoBase 是借助 AI 建構、執行與演進業務系統的開源平台。BunBase 跟隨 NocoBase 3，並對工作區、命令列工具和應用伺服器進行調整，使其執行在 [Bun](https://bun.sh/) 執行環境上。

> [!NOTE]
> BunBase 是一個獨立專案，與 NocoBase Pte. Ltd. 及 Bun 專案沒有隸屬關係，也未獲得其認可或維護。「NocoBase」和「Bun」是其各自所有者的名稱，此處僅用於說明這些程式碼的來源及其執行環境。

## 為什麼選擇 BunBase

- **以 Bun 作為執行環境。** 使用 `bun install` 安裝工作區，使用 `bun --bun nocobase` 執行 CLI，並直接從 TypeScript 原始碼啟動應用伺服器。
- **相同的基礎。** 權限、工作流程、檔案和外掛架構皆原封不動地來自 NocoBase 3，因此其文件依然適用。
- **緊跟上游。** 本分支盡量保持改動精簡並跟進 NocoBase 的版本發佈，讓原專案的修正和新功能持續同步進來。

## 狀態

Bun 支援仍在積極開發中。Bun 1.4+ 是套件管理器，`bun.lock` 是唯一的鎖定檔，並且可以執行整個技術堆疊：工作區安裝、CLI（`config`、`db`、`dev`、`build`、`start`）、開發工具、基於 `Bun.serve` 的應用伺服器以及正式環境部署（Docker、pm2）。CI 在每次變更時透過冒煙測試、在 Bun 上以 Vitest 執行的各套件測試（少數列出的套件除外）以及每種資料庫方言的整合測試進行檢查。Node.js 24+ 仍是參考執行環境並持續可用：品質檢查仍在其上執行。詳情見 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)。

## 快速開始

需要 Bun 1.4+ 和 Git。Windows 使用者請使用 WSL。以下範例使用 SQLite，無需另外架設資料庫伺服器。

> [!TIP]
> 剛開始接觸，或者在用 Windows？[WSL 逐步安裝指南](./guides/install-wsl.md)（英文，另有[葡萄牙文版](./guides/install-wsl.pt-BR.md)）從安裝 WSL 和 Ubuntu 一路講到首次登入，並附有疑難排解一節。

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` 讓 Bun（而不是 `PATH` 中的 `node`）執行 CLI 及其啟動的程序，例如 Vite 和 API 伺服器。 安裝腳本會依名稱呼叫 `node`。如果你的 `node` 低於 24 版或不存在，請在安裝前讓 Bun 以這個名稱執行：

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

要確認一切在 Bun 上正常運作，請在儲存庫根目錄執行 `bun run bun:smoke`：它會以 SQLite 啟動預設範本，並檢查健康狀態、登入、API 和即時 WebSocket。

## 文件

BunBase 保留了 NocoBase 的架構和 API，因此建構應用和外掛請參考 [NocoBase 文件](https://docs.nocobase.com/)。Bun 相關的說明請見 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)。

## 社群與貢獻

- 僅在 Bun 上或本分支中出現的問題，請在 [BunBase Issues](https://github.com/pedroisoares/bunbase/issues) 中回報。
- 在上游 Node.js 環境中同樣出現的問題，請在 [NocoBase Issues](https://github.com/nocobase/nocobase/issues) 中回報；一般性問題可在 [NocoBase 論壇](https://forum.nocobase.com/) 提問。

歡迎貢獻。修改本儲存庫之前，請先閱讀 [AGENTS.md](./AGENTS.md) 以及與你的改動相關的開發說明。

## 授權與署名

BunBase 源自 NocoBase，版權歸 NocoBase Pte. Ltd. 所有。程式碼仍遵循 [NocoBase 授權協議](./LICENSE.txt)，其社群版條款納入了 [Apache License 2.0](./LICENSE-APACHE.txt)。程式碼中的版權和智慧財產權聲明，以及授權協議要求在應用介面中保留的 NocoBase 聲明，皆維持原樣。BunBase 的名稱和標誌僅用於本分支的文件。
