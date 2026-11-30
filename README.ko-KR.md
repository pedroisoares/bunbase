<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>Bun에서 실행되는 NocoBase 3.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | 한국어

BunBase는 [NocoBase](https://github.com/nocobase/nocobase)의 커뮤니티 포크입니다. NocoBase는 AI와 함께 비즈니스 시스템을 구축하고 운영하며 발전시키는 오픈소스 플랫폼입니다. BunBase는 NocoBase 3를 따라가면서 워크스페이스, 커맨드라인 도구, 애플리케이션 서버를 [Bun](https://bun.sh/) 런타임에서 실행되도록 조정합니다.

> [!NOTE]
> BunBase는 독립 프로젝트입니다. NocoBase Pte. Ltd. 또는 Bun 프로젝트와 제휴 관계가 없으며, 이들의 보증이나 유지보수를 받지 않습니다. "NocoBase"와 "Bun"은 각 소유자의 이름이며, 여기서는 이 코드의 출처와 실행 환경을 설명하기 위해서만 사용합니다.

## BunBase를 선택하는 이유

- **Bun 런타임.** `bun install`로 워크스페이스를 설치하고, `bun --bun nocobase`로 CLI를 실행하며, 애플리케이션 서버를 TypeScript 소스에서 바로 시작할 수 있습니다.
- **같은 기반.** 권한, 워크플로, 파일, 플러그인 아키텍처는 모두 NocoBase 3 그대로이므로 NocoBase 문서를 그대로 참고할 수 있습니다.
- **업스트림과 가깝게.** 이 포크는 변경을 작게 유지하고 NocoBase 릴리스를 따라가, 원 프로젝트의 수정 사항과 기능이 계속 반영되도록 하는 것을 목표로 합니다.

## 상태

Bun 지원은 활발히 개발 중입니다. Bun 1.4+가 패키지 매니저이며 `bun.lock`이 유일한 잠금 파일이고, 워크스페이스 설치, CLI(`config`, `db`, `dev`, `build`, `start`), 개발 도구, `Bun.serve` 기반 애플리케이션 서버, 프로덕션 배포(Docker, pm2)까지 전체 스택을 실행합니다. CI는 변경마다 스모크 테스트, Bun에서 Vitest로 실행하는 패키지 테스트 스위트(목록에 있는 일부 패키지 제외), 모든 데이터베이스 방언의 통합 테스트 스위트로 이를 확인합니다. Node.js 24+는 여전히 기준 런타임이며 계속 동작합니다. 품질 검사는 여전히 Node.js에서 실행됩니다. 자세한 내용은 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)에 있습니다.

## 빠른 시작

Bun 1.4+와 Git이 필요합니다. Windows 사용자는 WSL을 사용하세요. 이 예제는 SQLite를 사용하므로 별도의 데이터베이스 서버가 필요 없습니다.

> [!TIP]
> 처음이거나 Windows를 사용하나요? [WSL 단계별 설치 가이드](./guides/install-wsl.md)(영어, [포르투갈어판](./guides/install-wsl.pt-BR.md)도 있음)는 WSL과 Ubuntu 설치부터 첫 로그인까지 모두 다루며, 문제 해결 섹션도 있습니다.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun`을 붙이면 `PATH`의 `node`가 아니라 Bun이 CLI와 CLI가 시작하는 Vite, API 서버 같은 프로세스를 실행합니다. 설치 스크립트는 `node`를 이름으로 호출합니다. `node`가 24 버전보다 오래되었거나 없다면, 설치 전에 Bun이 그 이름으로 응답하도록 설정하세요.

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Bun에서 모든 것이 동작하는지 확인하려면 저장소 루트에서 `bun run bun:smoke`를 실행하세요. 기본 템플릿을 SQLite로 시작하고 헬스 체크, 로그인, API, 실시간 WebSocket을 확인합니다.

## 문서

BunBase는 NocoBase의 아키텍처와 API를 유지하므로, 애플리케이션과 플러그인 개발은 [NocoBase 문서](https://docs.nocobase.com/)를 참고하세요. Bun 관련 참고 사항은 [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md)에 있습니다.

## 커뮤니티와 기여

- Bun에서만, 또는 이 포크에서만 발생하는 문제는 [BunBase Issues](https://github.com/pedroisoares/bunbase/issues)에 보고하세요.
- 업스트림의 Node.js 환경에서도 발생하는 문제는 [NocoBase Issues](https://github.com/nocobase/nocobase/issues)에 보고하고, 일반적인 질문은 [NocoBase 포럼](https://forum.nocobase.com/)에 남겨 주세요.

기여를 환영합니다. 이 저장소를 변경하기 전에 [AGENTS.md](./AGENTS.md)와 변경 내용에 관련된 개발 안내를 읽어 주세요.

## 라이선스와 출처 표시

BunBase는 NocoBase에서 파생되었으며, 저작권은 NocoBase Pte. Ltd.에 있습니다. 코드는 계속 [NocoBase 라이선스 계약](./LICENSE.txt)을 따르며, 그 Community Edition 조항에는 [Apache License 2.0](./LICENSE-APACHE.txt)이 포함되어 있습니다. 코드 안의 저작권 및 지식재산권 고지와, 라이선스가 애플리케이션 화면에 요구하는 NocoBase 표시는 그대로 유지됩니다. BunBase 이름과 로고는 이 포크의 문서에만 적용됩니다.
