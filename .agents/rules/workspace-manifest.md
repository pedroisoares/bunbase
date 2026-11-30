# Workspace Manifest

Read this before changing the root `package.json` fields Bun reads for the workspace (`workspaces`, `overrides`, `trustedDependencies`) or `bunfig.toml`, or when `bun install` reports an install script it blocked.

## Where the Workspace Is Declared

Bun is the workspace's package manager, and `bun.lock` is its only lockfile. The root `package.json` declares the workspace: `workspaces.packages` lists the member globs, `workspaces.catalog` the shared versions that a `catalog:` range resolves to, `overrides` the forced transitive versions, and `trustedDependencies` the packages whose install scripts run. `bunfig.toml` holds the install settings: the isolated linker, under which a package only resolves what it declares, and the minimum release age with its exclusions. JSON has no comments, so the reasons for the entries live in this file; update it in the same change as the entry.

Run `bun install` after editing any of these, commit `bun.lock`, and run `bun install --frozen-lockfile` before pushing: CI installs that way and fails on a lockfile that does not match the manifests.

## Overrides

Each security override names the advisories it closes and the condition under which it can be removed. Remove one when its condition holds, rather than leaving it to pin a version nothing needs any more.

| Selector                                    | Forced to  | Advisories                                                                                                                                                                                                       | Remove when                                                                                                                    |
| ------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `argparse@>=1.0.0 <1.0.10`                  | `^1.0.10`  | GHSA-35jh-r3h4-6jhm, GHSA-4xc9-xhrj-v574, GHSA-jf85-cpcp-j695                                                                                                                                                    | Mammoth requires argparse >= 1.0.10, which removes its vulnerable Lodash 3 dependency                                          |
| `ansi-regex@>=5.0.0 <5.0.1`                 | `^5.0.1`   | GHSA-93q8-gq69-wqmw                                                                                                                                                                                              | all CLI and Docker dependencies require ansi-regex >= 5.0.1                                                                    |
| `@azure/identity@>=4.0.0 <4.14.1`           | `^4.14.1`  | GHSA-xcx6-jx8p-x3h5                                                                                                                                                                                              | tedious and unstorage require @azure/identity >= 4.14.1, which supports patched MSAL 7 without forcing its old MSAL 5 contract |
| `pdfjs-dist@>=5.0.0 <6.2.108`               | `^6.2.108` | GHSA-hq66-cqwq-w95j                                                                                                                                                                                              | officeparser requires pdfjs-dist >= 6.2.108; its PDF and worker APIs are covered by extraction tests                           |
| `undici@>=7.0.0 <7.30.1`                    | `^7.30.1`  | GHSA-rfgv-xxqx-mfg5, GHSA-w293-vg96-wgc3, GHSA-xjj6-f33q-929c, GHSA-4w7w-5xrc-9h26, GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm                                                                                     | the AI SDK requires undici >= 7.30.1                                                                                           |
| `undici@>=8.0.0 <8.12.2`                    | `8.12.2`   | GHSA-rfgv-xxqx-mfg5, GHSA-w293-vg96-wgc3, GHSA-vp8m-p9jh-q5pm, GHSA-xjj6-f33q-929c, GHSA-4w7w-5xrc-9h26, GHSA-2m5v-pch6-74hx, GHSA-qrxm-fqhp-jwvm                                                                | jsdom and unifont require undici >= 8.12.2                                                                                     |
| `@modelcontextprotocol/sdk@>=1.0.0 <1.32.0` | `^1.32.0`  | GHSA-6qxp-vccf-f47h, GHSA-22jm-h49p-29qw, GHSA-46jr-4wx8-v453, GHSA-f897-62hf-6gxq                                                                                                                               | the Claude agent SDK requires @modelcontextprotocol/sdk >= 1.32.0                                                              |
| `body-parser@>=2.0.0 <2.4.0`                | `^2.4.0`   | GHSA-27r3-jxmh-p828                                                                                                                                                                                              | the MCP SDK requires body-parser >= 2.4.0                                                                                      |
| `dompurify@>=3.0.0 <3.4.17`                 | `^3.4.17`  | GHSA-cg2g-xh64-v4q7, GHSA-mrv2-3pqr-j5jr, GHSA-c6gr-qvv4-5v3f                                                                                                                                                    | Mermaid requires dompurify >= 3.4.17                                                                                           |
| `fast-uri@>=3.0.0 <3.1.9`                   | `^3.1.9`   | GHSA-5jgf-p345-68v8, GHSA-f65p-4m7j-42xc, GHSA-fph4-wmhf-6fwf, GHSA-jqff-g426-hqxp, GHSA-qw65-cvwx-89v3, GHSA-hrr3-gc8f-f4qj, GHSA-w74x-v6f9-j3xg, GHSA-xhq7-xmqj-769h, GHSA-wjr9-j795-jxcr, GHSA-333x-w4r6-6crp | Ajv requires fast-uri >= 3.1.9                                                                                                 |
| `brace-expansion@>=5.0.0 <5.0.12`           | `^5.0.12`  | GHSA-q2hr-2g5m-vwhr, GHSA-qhr7-859c-m2p7, GHSA-6j4f-fj2g-mc7p                                                                                                                                                    | minimatch requires brace-expansion >= 5.0.12                                                                                   |
| `prosemirror-view@>=1.0.0 <1.42.3`          | `^1.42.3`  | GHSA-c8x8-7fp4-3x9w                                                                                                                                                                                              | Tiptap and ProseMirror require prosemirror-view >= 1.42.3                                                                      |
| `systeminformation@>=5.0.0 <5.33.16`        | `^5.33.16` | GHSA-4vjg-vx72-qq4g, GHSA-7648-jmwf-vw7j, GHSA-3f7j-7jwc-fxfj                                                                                                                                                    | @dotenvx/dotenvx requires systeminformation >= 5.33.16                                                                         |

The remaining entries keep the AI stack on one Zod release per major version. `zod@^4.0.0` resolves every transitive Zod 4 consumer to the catalog's Zod, so they are patched without moving the AI stack off Zod 3. `@anthropic-ai/sdk`, the `@langchain/*` packages, `langchain`, `@modelcontextprotocol/sdk` and `openai` each get Zod `3.25.76` through a `parent>zod` override. `ollama-ai-provider-v2>@ai-sdk/provider-utils` constrains Ollama's provider-utils range to the catalog's release set in workspace builds; it does not constrain an application's own installation of the Agents plugin.

## Patched Dependencies

`patchedDependencies` in the root `package.json` applies a patch from `patches/` to an exact dependency version on every install, and `bun.lock` records it. Make one with `bun patch <package>@<version>`, edit the copy under `node_modules`, then `bun patch --commit node_modules/<package>`; a version bump of that dependency needs the patch made again for the new version.

No dependency is patched at the moment. List every patch added later in a table here, with why it exists and when it goes.

## Install Scripts

Bun runs the install scripts of the packages `trustedDependencies` lists and blocks every other one; `bun pm untrusted` lists the blocked ones. The trusted ones are `esbuild` and `@swc/core` (their binaries), `@biomejs/biome` (its platform binary), and `oracledb` (its native driver). `@nocobase/create-app` writes `esbuild` and `oracledb` into every generated application (`TRUSTED_DEPENDENCIES` in `packages/tools/create-app/src/lib/bun-workspace.ts`), and the app-installer adds them to an application it downloads, so the deployment `dist/package.json` that `@nocobase/app-cli` writes from them builds the same drivers.

These are left untrusted on purpose, so their scripts never run:

- `better-sqlite3` ships prebuilt binaries for every platform NocoBase supports and loads them first. Its implicit node-gyp build compiles nothing when one matches, yet still fails on a machine without `make`.
- `tesseract.js` and `@parcel/watcher` work without their scripts.
- `ssh2`, `cpu-features` and `protobufjs` arrive through dockerode (`@nocobase/app-host-docker`). `ssh2` only compiles an optional native crypto binding and falls back to JavaScript without it; `cpu-features` is that binding's optional helper; `protobufjs`'s script only prints a version notice.
- `@scarf/scarf` arrives through swagger-ui-dist, a development dependency of `@nocobase/app-server`; its script only reports download analytics.
- `@mongodb-js/zstd` and `node-liblzma` are just-bash's optional archive codecs, outside the configured virtual command set.

A new native dependency that needs its script goes into `trustedDependencies` here, into `TRUSTED_DEPENDENCIES` when generated applications need it too, and into this file with the reason.

## Optional Native Accelerators

pnpm's `ignoredOptionalDependencies` has no Bun counterpart, so `msgpackr-extract` and its platform packages are installed in the workspace. msgpackr uses them when present and falls back to JavaScript otherwise. The deployment build removes them from `dist/node_modules`, so a deployment does not carry one more native module to retarget.
