---
'@nocobase/app-server': minor
'@nocobase/app-cli': minor
'@nocobase/db-testkit': minor
'@nocobase/db-sqlite': patch
'@nocobase/app-template-default': minor
'@nocobase/app-template-examples': minor
---

Run production on Bun: a standalone server listens with `Bun.serve` and Bun's native WebSockets when it runs on Bun (`@nocobase/app-server/bun`, with `APP_SERVER_ADAPTER=node` to keep the Node adapter), with the upgrade proxy, shutdown and timeouts adapted to it. `nocobase build --runtime bun` targets native binaries at Bun and records it in `dist/package.json`, the templates' Dockerfile takes `--build-arg RUNTIME=bun`, their pm2 configuration runs a Bun build with `bun`, and `NOCOBASE_TEST_RUNTIME=bun` runs a dialect's integration suite on Bun.
