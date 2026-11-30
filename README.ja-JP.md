<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>Bun で動く NocoBase 3。</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | 日本語 | [한국어](./README.ko-KR.md)

BunBase は [NocoBase](https://github.com/nocobase/nocobase) のコミュニティフォークです。NocoBase は、AI とともに業務システムを構築・運用・進化させるためのオープンソースプラットフォームです。BunBase は NocoBase 3 に追従し、ワークスペース、コマンドラインツール、アプリケーションサーバーを [Bun](https://bun.sh/) ランタイムで動くように調整しています。

> [!NOTE]
> BunBase は独立したプロジェクトです。NocoBase Pte. Ltd. および Bun プロジェクトとは提携しておらず、承認や保守も受けていません。「NocoBase」と「Bun」はそれぞれの所有者の名称であり、ここではこのコードの出自と動作環境を示すためだけに使用しています。

## BunBase を選ぶ理由

- **ランタイムに Bun を採用。** `bun install` でワークスペースをインストールし、`bun --bun nocobase` で CLI を実行し、アプリケーションサーバーを TypeScript ソースから直接起動できます。
- **同じ基盤。** 権限、ワークフロー、ファイル、プラグインアーキテクチャはすべて NocoBase 3 のままなので、そのドキュメントがそのまま使えます。
- **上流に近い。** フォークでの変更を小さく保ち、NocoBase のリリースに追従することで、元のプロジェクトの修正や新機能を取り込み続けることを目指しています。

## ステータス

Bun 対応は活発に開発中です。Bun 1.4+ がパッケージマネージャーで、`bun.lock` が唯一のロックファイルです。ワークスペースのインストール、CLI（`config`、`db`、`dev`、`build`、`start`）、開発ツール、`Bun.serve` 上のアプリケーションサーバー、本番デプロイ（Docker、pm2）まで、スタック全体が Bun で動作します。CI は変更のたびに、スモークテスト、Bun 上の Vitest によるパッケージのテストスイート（一覧にある一部のパッケージを除く）、各データベース方言の統合テストスイートで確認しています。基準となるランタイムは引き続き Node.js 24+ で、これまでどおり動作します。品質チェックは Node.js 上で実行されます。詳細は [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md) を参照してください。

## クイックスタート

Bun 1.4+ と Git が必要です。Windows では WSL を使用してください。以下の例は SQLite を使うため、別途データベースサーバーは不要です。

> [!TIP]
> はじめての方や Windows をお使いの方は、[WSL へのステップバイステップのインストールガイド](./guides/install-wsl.md)（英語、[ポルトガル語版](./guides/install-wsl.pt-BR.md)もあります）をご覧ください。WSL と Ubuntu のインストールから最初のサインインまでを説明し、トラブルシューティングの節もあります。

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` を付けると、`PATH` 上の `node` ではなく Bun が CLI と、それが起動する Vite や API サーバーなどのプロセスを実行します。 インストールスクリプトは `node` を名前で呼び出します。お使いの `node` がバージョン 24 より古いか存在しない場合は、インストール前に Bun がその名前で応答するようにしてください。

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Bun ですべてが動作することを確認するには、リポジトリのルートで `bun run bun:smoke` を実行します。デフォルトテンプレートを SQLite で起動し、ヘルスチェック、サインイン、API、リアルタイム WebSocket を確認します。

## ドキュメント

BunBase は NocoBase のアーキテクチャと API を維持しているため、アプリケーションやプラグインの開発には [NocoBase ドキュメント](https://docs.nocobase.com/) を参照してください。Bun 固有の注意点は [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md) にあります。

## コミュニティとコントリビューション

- Bun 上、またはこのフォークでのみ発生する問題は [BunBase Issues](https://github.com/pedroisoares/bunbase/issues) で報告してください。
- 上流の Node.js 環境でも発生する問題は [NocoBase Issues](https://github.com/nocobase/nocobase/issues) で報告し、一般的な質問は [NocoBase フォーラム](https://forum.nocobase.com/) でどうぞ。

コントリビューションを歓迎します。このリポジトリを変更する前に、[AGENTS.md](./AGENTS.md) と変更内容に関係する開発手順を読んでください。

## ライセンスと帰属表示

BunBase は NocoBase から派生したもので、著作権は NocoBase Pte. Ltd. に帰属します。コードは引き続き [NocoBase ライセンス契約](./LICENSE.txt) の下にあり、その Community Edition の条件には [Apache License 2.0](./LICENSE-APACHE.txt) が組み込まれています。コード内の著作権および知的財産に関する表示と、ライセンスがアプリケーション画面に求める NocoBase の表示は、そのまま維持しています。BunBase の名称とロゴは、このフォークのドキュメントにのみ適用されます。
