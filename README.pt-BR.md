<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, rodando no Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | Português | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase é um fork comunitário do [NocoBase](https://github.com/nocobase/nocobase), a plataforma open source para criar, operar e evoluir sistemas de negócio com IA. Ele acompanha o NocoBase 3 e adapta o workspace, a ferramenta de linha de comando e o servidor da aplicação para rodar no runtime [Bun](https://bun.sh/).

> [!NOTE]
> O BunBase é um projeto independente. Ele não é afiliado, endossado nem mantido pela NocoBase Pte. Ltd. ou pelo projeto Bun. "NocoBase" e "Bun" são nomes de seus respectivos donos e aparecem aqui apenas para indicar de onde este código vem e em que ele roda.

## Por que BunBase

- **Bun como runtime.** Instale o workspace com `bun install`, rode a CLI com `bun --bun nocobase` e inicie o servidor da aplicação direto do código-fonte TypeScript.
- **A mesma base.** Permissões, workflows, arquivos e a arquitetura de plugins vêm do NocoBase 3 sem alterações, então a documentação dele continua valendo.
- **Perto do upstream.** O fork busca manter suas mudanças pequenas e acompanhar as versões do NocoBase, para que correções e recursos do projeto original continuem chegando.

## Status

O suporte ao Bun está em desenvolvimento ativo. O Bun 1.4+ é o gerenciador de pacotes, com o `bun.lock` como único lockfile, e roda a pilha inteira: a instalação do workspace, a CLI (`config`, `db`, `dev`, `build`, `start`), as ferramentas de desenvolvimento, o servidor da aplicação no `Bun.serve` e os deploys de produção (Docker, pm2). O CI confere isso a cada mudança com um smoke test, as suítes de testes dos pacotes no Vitest sobre o Bun (exceto alguns pacotes listados) e a suíte de integração de cada dialeto de banco de dados. O Node.js 24+ continua sendo o runtime de referência e segue funcionando: as verificações de qualidade ainda rodam nele. Os detalhes estão em [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Início rápido

Requer Bun 1.4+ e Git. Usuários de Windows devem usar o WSL. Os exemplos usam SQLite, então não é preciso um servidor de banco de dados separado.

> [!TIP]
> Está começando agora ou usa Windows? O [guia passo a passo de instalação no WSL](./guides/install-wsl.pt-BR.md) mostra tudo, da instalação do WSL e do Ubuntu até o primeiro login, e tem uma seção de resolução de problemas.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

O `--bun` faz o Bun, e não o `node` do seu `PATH`, executar a CLI e os processos que ela inicia, como o Vite e o servidor da API. Os scripts de instalação chamam `node` pelo nome. Se o seu `node` for anterior à versão 24 ou não existir, deixe o Bun responder por esse nome antes de instalar:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Para conferir se tudo funciona no Bun, rode `bun run bun:smoke` na raiz do repositório: ele sobe o template padrão com SQLite e verifica health, login, a API e o WebSocket em tempo real.

## Documentação

O BunBase mantém a arquitetura e as APIs do NocoBase, então a [documentação do NocoBase](https://docs.nocobase.com/) é o guia para criar aplicações e plugins. As notas específicas do Bun ficam em [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Comunidade e contribuições

- Relate problemas que só acontecem no Bun, ou neste fork, nas [Issues do BunBase](https://github.com/pedroisoares/bunbase/issues).
- Relate problemas que também acontecem no Node.js upstream nas [Issues do NocoBase](https://github.com/nocobase/nocobase/issues), e tire dúvidas gerais no [fórum do NocoBase](https://forum.nocobase.com/).

Contribuições são bem-vindas. Antes de alterar este repositório, leia o [AGENTS.md](./AGENTS.md) e as instruções de desenvolvimento relacionadas à sua mudança.

## Licença e atribuição

O BunBase é derivado do NocoBase, copyright NocoBase Pte. Ltd. O código continua sob o [Contrato de Licença do NocoBase](./LICENSE.txt), cujos termos da Community Edition incorporam a [Apache License 2.0](./LICENSE-APACHE.txt). Os avisos de copyright e de propriedade intelectual no código, e a menção ao NocoBase que a licença exige na interface da aplicação, são mantidos como estão. O nome e o logo BunBase se aplicam apenas à documentação deste fork.
