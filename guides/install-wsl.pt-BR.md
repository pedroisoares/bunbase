# Instalar o BunBase no Windows com WSL

[English](./install-wsl.md) | Português

Este guia leva você do zero até a tela inicial do BunBase rodando no seu computador com Windows, usando o WSL (o Linux que roda dentro do Windows). Ele foi pensado para quem só quer instalar e testar: você não precisa saber programar, basta copiar e colar os comandos na ordem. A instalação completa leva de 20 a 40 minutos, dependendo da sua internet.

O BunBase vai usar o SQLite, um banco de dados que fica num arquivo dentro do projeto, então você não precisa instalar PostgreSQL, MySQL nem nenhum outro servidor de banco de dados.

## O que você precisa

- Windows 10 (versão 22H2) ou Windows 11.
- Pelo menos 8 GB de memória RAM e 10 GB livres no disco.
- Uma conta de administrador no Windows, para instalar o WSL.
- Internet durante a instalação.

> [!TIP]
> Os blocos de código deste guia são para copiar e colar. Os blocos que começam com o comentário `# PowerShell` são digitados no PowerShell do Windows; todos os outros são digitados no terminal do Ubuntu. Para colar no terminal do Ubuntu, use o botão direito do mouse ou `Ctrl+Shift+V`.

## Passo 1: instalar o WSL e o Ubuntu

Abra o menu Iniciar, procure **PowerShell**, clique com o botão direito e escolha **Executar como administrador**. Depois rode:

```powershell
# PowerShell
wsl --install -d Ubuntu
```

Reinicie o computador quando o Windows pedir. Na primeira vez que o Ubuntu abrir, ele pede um **nome de usuário** e uma **senha** para o Linux. Escolha um nome simples, só com letras minúsculas, números e `_` (por exemplo `pedro_soares`). A senha não aparece enquanto você digita; isso é normal. Guarde essa senha, porque ela será pedida pelo comando `sudo`.

Se você já tinha o WSL instalado, confira se o Ubuntu está na versão 2 do WSL:

```powershell
# PowerShell
wsl --list --verbose
```

A coluna `VERSION` deve mostrar `2`. Se mostrar `1`, converta com `wsl --set-version Ubuntu 2`.

## Passo 2: entrar com o seu usuário, e não como root

Abra o Ubuntu pelo menu Iniciar (ou digite `wsl` no PowerShell) e rode:

```bash
whoami
```

Se aparecer o seu nome de usuário, pule para o passo 3. Se aparecer `root`, o Ubuntu foi instalado sem um usuário comum. Usar o BunBase como root funciona mal (arquivos ficam com o dono errado e o `sudo` perde o sentido), então crie um usuário agora. Troque `pedro_soares` pelo nome que você quiser:

```bash
adduser pedro_soares
usermod -aG sudo pedro_soares
printf '[user]\ndefault=pedro_soares\n' >> /etc/wsl.conf
```

O `adduser` pede uma senha e alguns dados opcionais (nome completo, telefone...); para os opcionais, basta apertar Enter. O último comando faz o Ubuntu abrir sempre com esse usuário. Agora feche o terminal do Ubuntu e, no PowerShell, desligue o WSL para que a mudança valha:

```powershell
# PowerShell
wsl --shutdown
```

Abra o Ubuntu de novo e rode `whoami`: agora deve aparecer o seu usuário. O comando `cd ~` leva você para a sua pasta pessoal, `/home/pedro_soares`, que é onde vamos instalar tudo.

> [!TIP]
> Se você só quiser entrar com outro usuário uma vez, sem mudar o padrão, use `wsl -u pedro_soares` no PowerShell.

## Passo 3: instalar as ferramentas básicas do Linux

```bash
sudo apt update
sudo apt install -y git curl unzip build-essential ca-certificates
```

O `sudo` pede a senha do seu usuário Linux.

## Passo 4: instalar o Bun

O Bun é o runtime JavaScript em que o BunBase roda. Você precisa do Bun 1.4 ou mais novo.

```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc
bun --version
```

O último comando deve mostrar `1.4.0` ou um número maior. Se você já tinha o Bun instalado numa versão mais antiga, atualize com `bun upgrade`.

## Passo 5: instalar o Node.js 24 e ativar o pnpm

Mesmo rodando no Bun, alguns scripts de instalação do projeto chamam o `node` e o `pnpm` pelo nome, e o BunBase exige o Node.js 24 ou mais novo. O jeito mais fácil de ter a versão certa é o [nvm](https://github.com/nvm-sh/nvm):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 24
nvm alias default 24
node --version
```

O último comando deve mostrar `v24.` seguido de mais números. Use o Node.js 24: é a versão em que o projeto é testado. Versões mais novas, como a 26, provavelmente funcionam, mas não são testadas e já não trazem o Corepack, usado logo abaixo.

Agora ative o Corepack. Ele faz o comando `pnpm` usar automaticamente a versão que o projeto pede (`pnpm@11.11.0`, definida no `package.json`), sem você precisar instalar o pnpm à mão:

```bash
corepack enable
```

Na primeira vez que o `pnpm` rodar, o Corepack pode perguntar se pode baixá-lo (`Do you want to continue? [Y/n]`). Responda `Y`.

> [!NOTE]
> Se você já tinha instalado o pnpm com `npm install -g pnpm`, remova essa cópia com `npm uninstall -g pnpm` antes do `corepack enable`, para não ficar com duas versões brigando.

## Passo 6: baixar o BunBase e instalar as dependências

Baixe o projeto dentro da sua pasta pessoal do Linux. Não use uma pasta do Windows, como `/mnt/c/Users/...`: lá tudo fica muitas vezes mais lento e o recarregamento automático do código não funciona.

```bash
cd ~
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install
```

O `bun install` baixa algumas centenas de megabytes e pode levar alguns minutos na primeira vez. Ele termina com uma linha parecida com `Checked 2004 installs across 2133 packages`.

## Passo 7 (opcional): conferir se tudo funciona

Antes de configurar a aplicação, você pode rodar o teste rápido do Bun. Ele sobe uma aplicação de teste, confere se o login, a API e a conexão em tempo real funcionam e depois apaga tudo o que criou:

```bash
bun run bun:smoke
```

Se tudo estiver certo, a última mensagem é `Bun runtime smoke test passed.` Rode este teste antes do passo 8: depois que a aplicação está configurada, ele se recusa a rodar para não mexer na sua configuração.

## Passo 8: configurar a aplicação

O BunBase não usa arquivo `.env`. A configuração fica num arquivo `config.yml`, que o comando abaixo cria para você a partir do modelo `config.example.yml`:

```bash
cd ~/bunbase/packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
```

O primeiro comando deve responder `Wrote .../config.yml for sqlite.` e o segundo, `No problems found.`

Mantenha sempre o `--bun` nos comandos `nocobase`: é ele que faz o Bun, e não o Node.js, rodar a aplicação.

## Passo 9: iniciar o BunBase

Ainda na pasta `~/bunbase/packages/templates/app-template-default`:

```bash
bun --bun nocobase dev
```

Na primeira vez ele cria o banco de dados e o usuário administrador. Quando terminar, aparece algo assim:

```text
  App dev server ready in 7.0s
  Local:     http://127.0.0.1:13000/main/
```

Copie o endereço da linha `Local:` e abra no navegador do Windows (Chrome, Edge, Firefox...). O WSL repassa esse endereço para o Windows automaticamente. Se a porta 13000 estiver ocupada, o BunBase usa a próxima livre, por isso use sempre o endereço que aparecer na linha `Local:`.

Deixe esse terminal aberto enquanto estiver usando o BunBase. As mensagens que aparecem nele, inclusive as de nível `40` (avisos), são normais.

## Passo 10: entrar no BunBase

Na tela de login, use o administrador criado na primeira inicialização:

| Campo             | Valor                                         |
| ----------------- | --------------------------------------------- |
| Username or email | `nocobase` (ou o e-mail `admin@nocobase.com`) |
| Password          | `admin123`                                    |

Esses dados vêm da seção `users.initialAdmin` do `config.yml` e só valem para a primeira inicialização: depois que o banco de dados existe, mudar o `config.yml` não muda a senha. Se for deixar o BunBase acessível para outras pessoas, troque a senha pelo próprio sistema depois de entrar.

## No dia a dia

**Parar o BunBase:** no terminal em que ele está rodando, aperte `Ctrl+C`.

**Iniciar de novo** (por exemplo, depois de reiniciar o computador): abra o Ubuntu e rode

```bash
cd ~/bunbase/packages/templates/app-template-default
bun --bun nocobase dev
```

Seus dados continuam lá: eles ficam no arquivo `database.sqlite` dessa pasta.

**Atualizar para a versão mais nova do BunBase:** o passo 8 altera dois arquivos do projeto (`package.json` e `pnpm-lock.yaml`), o que impede o `git pull`. Desfaça essas alterações, atualize, reinstale e refaça só a parte do driver do SQLite, preservando o seu `config.yml`:

```bash
cd ~/bunbase
git checkout -- packages/templates/app-template-default/package.json pnpm-lock.yaml
git pull
rm -f bun.lock
bun install
cd packages/templates/app-template-default
mv config.yml config.yml.bak
bun --bun nocobase config init --dialect sqlite
mv config.yml.bak config.yml
bun --bun nocobase config check
```

**Começar do zero** (apagando todos os dados): pare o BunBase e rode

```bash
cd ~/bunbase/packages/templates/app-template-default
rm -f config.yml database.sqlite database.sqlite-wal database.sqlite-shm
```

Depois volte ao passo 8.

## Resolução de problemas

**`cp: cannot stat '.env.example': No such file or directory`**: o BunBase não usa `.env`. Siga o passo 8, que cria o `config.yml`.

**`Node.js 24 or later is required` durante o `bun install`**: o `node` ativo é antigo. Rode `nvm use 24` (ou refaça o passo 5) e confira com `node --version`. Se você não quiser instalar o Node.js, dá para deixar o próprio Bun responder pelo nome `node`:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
echo 'export PATH="$HOME/.bun-node:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

Nesse modo, `node --version` não funciona; use `node -p process.version` para conferir. O `pnpm` ainda precisa existir, então instale-o com `bun add -g pnpm@11.11.0`.

**`pnpm: command not found` ou `corepack: command not found`**: refaça o passo 5. Se o seu Node.js for o 25 ou mais novo, ele não traz mais o Corepack: instale o Node.js 24 com `nvm install 24 && nvm alias default 24`, ou instale o Corepack com `npm install -g corepack`.

**`bun: command not found` ou `nvm: command not found` logo depois de instalar**: o terminal ainda não leu as alterações do instalador. Rode `source ~/.bashrc` ou feche e abra o Ubuntu.

**`config.yml already exists` ao rodar `bun run bun:smoke`**: o teste rápido só roda antes do passo 8. Ele não é necessário depois que a aplicação já abre no navegador.

**`Already configured` ao rodar `config init`**: a aplicação já está configurada, pode seguir para o passo 9. Para recomeçar, veja "Começar do zero" acima.

**`@nocobase/db-sqlite is declared only in devDependencies` no `config check`**: o `package.json` foi restaurado (por exemplo, depois de um `git pull`). Rode os três comandos com `mv config.yml` da seção "Atualizar".

**`git pull` reclama de alterações locais em `package.json` ou `pnpm-lock.yaml`**: siga a seção "Atualizar", que desfaz essas alterações antes de puxar a nova versão.

**O navegador do Windows não abre o endereço**: confira se o terminal mostrou a linha `Local:` e se ele continua aberto. Tente trocar `127.0.0.1` por `localhost` no endereço. Se mesmo assim não abrir, confira no PowerShell, com `wsl --list --verbose`, que o Ubuntu está no WSL 2, e veja se o arquivo `C:\Users\<seu usuário>\.wslconfig` tem a linha `localhostForwarding=false`; se tiver, remova-a e rode `wsl --shutdown`.

**A instalação ou a inicialização trava ou o Ubuntu fecha sozinho**: pode faltar memória. Por padrão, o WSL usa metade da RAM do computador. Feche programas pesados no Windows ou crie o arquivo `C:\Users\<seu usuário>\.wslconfig` com o conteúdo abaixo e rode `wsl --shutdown`:

```ini
[wsl2]
memory=6GB
```

**Tudo está muito lento**: confira com `pwd` que o projeto está em `/home/...` e não em `/mnt/c/...`. Se estiver em `/mnt/c`, refaça o passo 6 dentro de `~`.

Se o seu problema não estiver aqui, abra uma issue em [Issues do BunBase](https://github.com/pedroisoares/bunbase/issues) com o comando que você rodou, a mensagem de erro completa e as saídas de `bun --version` e `node --version`.
