<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, betrieben mit Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | Deutsch | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase ist ein Community-Fork von [NocoBase](https://github.com/nocobase/nocobase), der Open-Source-Plattform zum Erstellen, Betreiben und Weiterentwickeln von Geschäftssystemen mit KI. Er folgt NocoBase 3 und passt den Workspace, das Kommandozeilenwerkzeug und den Anwendungsserver an die Laufzeitumgebung [Bun](https://bun.sh/) an.

> [!NOTE]
> BunBase ist ein unabhängiges Projekt. Es ist weder mit NocoBase Pte. Ltd. noch mit dem Bun-Projekt verbunden und wird von diesen weder unterstützt noch betreut. „NocoBase“ und „Bun“ sind Namen ihrer jeweiligen Inhaber und werden hier nur verwendet, um zu beschreiben, woher dieser Code stammt und worauf er läuft.

## Warum BunBase

- **Bun als Laufzeitumgebung.** Installieren Sie den Workspace mit `bun install`, führen Sie die CLI mit `bun --bun nocobase` aus und starten Sie den Anwendungsserver direkt aus seinen TypeScript-Quellen.
- **Dasselbe Fundament.** Berechtigungen, Workflows, Dateien und die Plugin-Architektur stammen unverändert aus NocoBase 3, daher gilt dessen Dokumentation weiterhin.
- **Nah am Upstream.** Der Fork hält seine Änderungen möglichst klein und folgt den NocoBase-Releases, damit Fehlerbehebungen und Funktionen aus dem Originalprojekt weiterhin einfließen.

## Status

Die Bun-Unterstützung befindet sich in aktiver Entwicklung. Bun 1.4+ ist der Paketmanager, mit `bun.lock` als einziger Lockfile, und führt den gesamten Stack aus: die Installation des Workspace, die CLI (`config`, `db`, `dev`, `build`, `start`), die Entwicklungswerkzeuge, den Anwendungsserver auf `Bun.serve` und Produktiv-Deployments (Docker, pm2). Die CI prüft das bei jeder Änderung mit einem Smoke-Test, den Testsuiten der Pakete unter Vitest auf Bun (mit Ausnahme einiger aufgeführter Pakete) und der Integrationssuite jedes Datenbankdialekts. Node.js 24+ bleibt die Referenz-Laufzeitumgebung und funktioniert weiterhin: Die Qualitätsprüfungen laufen nach wie vor darauf. Die Details stehen in [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Schnellstart

Erfordert Bun 1.4+ und Git. Windows-Nutzer sollten WSL verwenden. Die Beispiele nutzen SQLite, daher ist kein separater Datenbankserver nötig.

> [!TIP]
> Neu dabei oder unter Windows? Die [Schritt-für-Schritt-Anleitung zur Installation unter WSL](./guides/install-wsl.md) (auf Englisch, auch [auf Portugiesisch](./guides/install-wsl.pt-BR.md)) führt durch alles, von der Installation von WSL und Ubuntu bis zur ersten Anmeldung, und enthält einen Abschnitt zur Fehlerbehebung.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` sorgt dafür, dass Bun und nicht das `node` in Ihrem `PATH` die CLI und die von ihr gestarteten Prozesse ausführt, etwa Vite und den API-Server. Installationsskripte rufen `node` beim Namen auf. Wenn Ihr `node` älter als Version 24 ist oder fehlt, lassen Sie Bun vor der Installation unter diesem Namen antworten:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Um zu prüfen, ob alles unter Bun funktioniert, führen Sie `bun run bun:smoke` im Stammverzeichnis des Repositorys aus: Es startet die Standardvorlage mit SQLite und prüft Health-Check, Anmeldung, API und den Echtzeit-WebSocket.

## Dokumentation

BunBase behält die Architektur und die APIs von NocoBase bei, daher ist die [NocoBase-Dokumentation](https://docs.nocobase.com/) der Leitfaden zum Erstellen von Anwendungen und Plugins. Bun-spezifische Hinweise stehen in [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Community und Beiträge

- Melden Sie Probleme, die nur unter Bun oder in diesem Fork auftreten, in den [BunBase-Issues](https://github.com/pedroisoares/bunbase/issues).
- Melden Sie Probleme, die auch upstream unter Node.js auftreten, in den [NocoBase-Issues](https://github.com/nocobase/nocobase/issues), und stellen Sie allgemeine Fragen im [NocoBase-Forum](https://forum.nocobase.com/).

Beiträge sind willkommen. Lesen Sie vor Änderungen an diesem Repository [AGENTS.md](./AGENTS.md) und die für Ihre Änderung relevanten Entwicklungsanweisungen.

## Lizenz und Namensnennung

BunBase ist von NocoBase abgeleitet, Copyright NocoBase Pte. Ltd. Der Code steht weiterhin unter der [NocoBase-Lizenzvereinbarung](./LICENSE.txt), deren Bedingungen für die Community Edition die [Apache License 2.0](./LICENSE-APACHE.txt) einschließen. Die Copyright- und Schutzrechtshinweise im Code sowie der NocoBase-Hinweis, den die Lizenz in der Anwendungsoberfläche verlangt, bleiben unverändert erhalten. Der Name und das Logo BunBase gelten nur für die Dokumentation dieses Forks.
