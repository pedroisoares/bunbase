<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, funcionando sobre Bun.</strong></p>

[English](./README.md) | Español | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase es un fork comunitario de [NocoBase](https://github.com/nocobase/nocobase), la plataforma de código abierto para crear, operar y hacer evolucionar sistemas de negocio con IA. Sigue a NocoBase 3 y adapta el workspace, la herramienta de línea de comandos y el servidor de la aplicación para ejecutarse sobre el runtime [Bun](https://bun.sh/).

> [!NOTE]
> BunBase es un proyecto independiente. No está afiliado, respaldado ni mantenido por NocoBase Pte. Ltd. ni por el proyecto Bun. "NocoBase" y "Bun" son nombres de sus respectivos propietarios y se usan aquí solo para indicar de dónde procede este código y sobre qué se ejecuta.

## Por qué BunBase

- **Bun como runtime.** Instala el workspace con `bun install`, ejecuta la CLI con `bun --bun nocobase` e inicia el servidor de la aplicación directamente desde su código fuente TypeScript.
- **La misma base.** Los permisos, los flujos de trabajo, los archivos y la arquitectura de plugins provienen de NocoBase 3 sin cambios, así que su documentación sigue siendo válida.
- **Cerca del upstream.** El fork procura mantener sus cambios pequeños y seguir las versiones de NocoBase, para que las correcciones y funciones del proyecto original sigan llegando.

## Estado

El soporte de Bun está en desarrollo activo. Bun 1.4+ es el gestor de paquetes, con `bun.lock` como único lockfile, y ejecuta toda la pila: la instalación del workspace, la CLI (`config`, `db`, `dev`, `build`, `start`), las herramientas de desarrollo, el servidor de la aplicación sobre `Bun.serve` y los despliegues de producción (Docker, pm2). La CI lo comprueba en cada cambio con una prueba de humo, las suites de pruebas de los paquetes con Vitest sobre Bun (salvo unos pocos paquetes listados) y la suite de integración de cada dialecto de base de datos. Node.js 24+ sigue siendo el runtime de referencia y sigue funcionando: las comprobaciones de calidad todavía se ejecutan en él. Los detalles están en [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Inicio rápido

Requiere Bun 1.4+ y Git. Los usuarios de Windows deben usar WSL. Estos ejemplos usan SQLite, así que no hace falta un servidor de base de datos aparte.

> [!TIP]
> ¿Empiezas desde cero o usas Windows? La [guía paso a paso de instalación en WSL](./guides/install-wsl.md) (en inglés, también [en portugués](./guides/install-wsl.pt-BR.md)) cubre todo, desde instalar WSL y Ubuntu hasta iniciar sesión, e incluye una sección de solución de problemas.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` hace que Bun, y no el `node` de tu `PATH`, ejecute la CLI y los procesos que esta inicia, como Vite y el servidor de la API. Los scripts de instalación llaman a `node` por su nombre. Si tu `node` es anterior a la versión 24 o no existe, deja que Bun responda a ese nombre antes de instalar:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Para comprobar que todo funciona sobre Bun, ejecuta `bun run bun:smoke` en la raíz del repositorio: inicia la plantilla por defecto con SQLite y comprueba el estado, el inicio de sesión, la API y el WebSocket en tiempo real.

## Documentación

BunBase conserva la arquitectura y las API de NocoBase, así que la [documentación de NocoBase](https://docs.nocobase.com/) es la guía para crear aplicaciones y plugins. Las notas específicas de Bun están en [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Comunidad y contribuciones

- Informa de los problemas que solo ocurren en Bun, o en este fork, en las [Issues de BunBase](https://github.com/pedroisoares/bunbase/issues).
- Informa de los problemas que también ocurren en Node.js upstream en las [Issues de NocoBase](https://github.com/nocobase/nocobase/issues), y plantea dudas generales en el [foro de NocoBase](https://forum.nocobase.com/).

Las contribuciones son bienvenidas. Antes de modificar este repositorio, lee [AGENTS.md](./AGENTS.md) y las instrucciones de desarrollo relacionadas con tu cambio.

## Licencia y atribución

BunBase deriva de NocoBase, copyright NocoBase Pte. Ltd. El código sigue bajo el [Acuerdo de Licencia de NocoBase](./LICENSE.txt), cuyos términos de la Community Edition incorporan la [Apache License 2.0](./LICENSE-APACHE.txt). Los avisos de copyright y de propiedad intelectual del código, y la mención a NocoBase que la licencia exige en la interfaz de la aplicación, se mantienen tal cual. El nombre y el logotipo de BunBase se aplican solo a la documentación de este fork.
