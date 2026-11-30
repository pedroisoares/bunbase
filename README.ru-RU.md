<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3 на Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | Русский | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase — это форк сообщества [NocoBase](https://github.com/nocobase/nocobase), платформы с открытым исходным кодом для создания, эксплуатации и развития бизнес-систем с помощью ИИ. Он следует за NocoBase 3 и адаптирует рабочее пространство, инструмент командной строки и сервер приложения для работы в среде выполнения [Bun](https://bun.sh/).

> [!NOTE]
> BunBase — независимый проект. Он не связан с NocoBase Pte. Ltd. или проектом Bun, не одобрен и не поддерживается ими. «NocoBase» и «Bun» — названия, принадлежащие их владельцам, и используются здесь только для того, чтобы указать, откуда взят этот код и на чём он работает.

## Почему BunBase

- **Bun как среда выполнения.** Устанавливайте рабочее пространство командой `bun install`, запускайте CLI через `bun --bun nocobase` и стартуйте сервер приложения прямо из исходников на TypeScript.
- **Та же основа.** Права доступа, рабочие процессы, файлы и архитектура плагинов взяты из NocoBase 3 без изменений, поэтому его документация остаётся актуальной.
- **Близко к upstream.** Форк старается держать изменения небольшими и следовать релизам NocoBase, чтобы исправления и новые возможности исходного проекта продолжали поступать.

## Статус

Поддержка Bun активно развивается. Bun 1.4+ является менеджером пакетов, `bun.lock` — единственный lock-файл, и Bun запускает весь стек: установку workspace, CLI (`config`, `db`, `dev`, `build`, `start`), инструменты разработки, сервер приложения на `Bun.serve` и продакшен-развёртывания (Docker, pm2). CI проверяет это при каждом изменении: smoke-тестом, наборами тестов пакетов в Vitest на Bun (кроме нескольких перечисленных пакетов) и интеграционными тестами каждого диалекта базы данных. Эталонной средой выполнения остаётся Node.js 24+, и он продолжает работать: проверки качества по-прежнему выполняются на нём. Подробности — в [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Быстрый старт

Нужны Bun 1.4+ и Git. Пользователям Windows следует использовать WSL. В примерах используется SQLite, поэтому отдельный сервер базы данных не нужен.

> [!TIP]
> Только начинаете или работаете в Windows? [Пошаговое руководство по установке в WSL](./guides/install-wsl.md) (на английском, также [на португальском](./guides/install-wsl.pt-BR.md)) описывает всё: от установки WSL и Ubuntu до первого входа, и содержит раздел по устранению неполадок.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

Флаг `--bun` заставляет Bun, а не `node` из вашего `PATH`, запускать CLI и процессы, которые она стартует, например Vite и API-сервер. Скрипты установки вызывают `node` по имени. Если ваш `node` старше версии 24 или отсутствует, перед установкой пусть Bun отвечает на это имя:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Чтобы проверить, что всё работает на Bun, выполните `bun run bun:smoke` в корне репозитория: скрипт запускает шаблон по умолчанию на SQLite и проверяет health, вход, API и WebSocket реального времени.

## Документация

BunBase сохраняет архитектуру и API NocoBase, поэтому руководством по созданию приложений и плагинов служит [документация NocoBase](https://docs.nocobase.com/). Заметки, относящиеся к Bun, находятся в [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Сообщество и участие

- Сообщайте о проблемах, которые возникают только на Bun или в этом форке, в [Issues BunBase](https://github.com/pedroisoares/bunbase/issues).
- О проблемах, которые воспроизводятся и в исходном проекте на Node.js, сообщайте в [Issues NocoBase](https://github.com/nocobase/nocobase/issues), а общие вопросы задавайте на [форуме NocoBase](https://forum.nocobase.com/).

Мы рады вкладу в проект. Перед изменениями в этом репозитории прочитайте [AGENTS.md](./AGENTS.md) и инструкции по разработке, относящиеся к вашему изменению.

## Лицензия и указание авторства

BunBase основан на NocoBase, copyright NocoBase Pte. Ltd. Код по-прежнему распространяется по [Лицензионному соглашению NocoBase](./LICENSE.txt), условия которого для Community Edition включают [Apache License 2.0](./LICENSE-APACHE.txt). Уведомления об авторских правах и интеллектуальной собственности в коде, а также упоминание NocoBase, которое лицензия требует в интерфейсе приложения, сохраняются без изменений. Название и логотип BunBase относятся только к документации этого форка.
