# Installing BunBase on Windows with WSL

English | [Português](./install-wsl.pt-BR.md)

This guide takes you from nothing to the BunBase home screen running on your Windows computer, using WSL (the Linux that runs inside Windows). It is written for people who just want to install it and try it out: you do not need to know how to program, only to copy and paste the commands in order. The whole installation takes 20 to 40 minutes, depending on your internet connection.

BunBase will use SQLite, a database that lives in a file inside the project, so you do not need to install PostgreSQL, MySQL or any other database server.

## What you need

- Windows 10 (version 22H2) or Windows 11.
- At least 8 GB of RAM and 10 GB of free disk space.
- An administrator account on Windows, to install WSL.
- An internet connection during the installation.

> [!TIP]
> The code blocks in this guide are meant to be copied and pasted. Blocks that start with the comment `# PowerShell` are typed into Windows PowerShell; all the others are typed into the Ubuntu terminal. To paste into the Ubuntu terminal, right-click or press `Ctrl+Shift+V`.

## Step 1: install WSL and Ubuntu

Open the Start menu, search for **PowerShell**, right-click it and choose **Run as administrator**. Then run:

```powershell
# PowerShell
wsl --install -d Ubuntu
```

Restart the computer when Windows asks. The first time Ubuntu opens, it asks for a Linux **username** and **password**. Pick a simple name with only lowercase letters, digits and `_` (for example `jane_doe`). The password is not shown while you type; that is normal. Remember it, because `sudo` will ask for it.

If you already had WSL installed, check that Ubuntu runs on WSL version 2:

```powershell
# PowerShell
wsl --list --verbose
```

The `VERSION` column should show `2`. If it shows `1`, convert it with `wsl --set-version Ubuntu 2`.

## Step 2: sign in as your own user, not as root

Open Ubuntu from the Start menu (or type `wsl` in PowerShell) and run:

```bash
whoami
```

If it prints your username, skip to step 3. If it prints `root`, Ubuntu was installed without a regular user. Running BunBase as root works poorly (files end up with the wrong owner and `sudo` becomes meaningless), so create a user now. Replace `jane_doe` with the name you want:

```bash
adduser jane_doe
usermod -aG sudo jane_doe
printf '[user]\ndefault=jane_doe\n' >> /etc/wsl.conf
```

`adduser` asks for a password and a few optional details (full name, phone...); press Enter to skip the optional ones. The last command makes Ubuntu always open as that user. Now close the Ubuntu terminal and, in PowerShell, shut WSL down so the change takes effect:

```powershell
# PowerShell
wsl --shutdown
```

Open Ubuntu again and run `whoami`: it should now print your username. `cd ~` takes you to your home folder, `/home/jane_doe`, which is where everything will be installed.

> [!TIP]
> To sign in as another user just once, without changing the default, run `wsl -u jane_doe` in PowerShell.

## Step 3: install the basic Linux tools

```bash
sudo apt update
sudo apt install -y git curl unzip build-essential ca-certificates
```

`sudo` asks for your Linux user's password.

## Step 4: install Bun

Bun is the JavaScript runtime BunBase runs on. You need Bun 1.4 or later.

```bash
curl -fsSL https://bun.sh/install | bash
source ~/.bashrc
bun --version
```

The last command should print `1.4.4` or a higher number. If you already had an older Bun, update it with `bun upgrade`.

## Step 5: install Node.js 24

Bun installs the project and runs it, but some of the project's install scripts and tools call `node` by name, and BunBase requires Node.js 24 or later. The easiest way to get the right version is [nvm](https://github.com/nvm-sh/nvm):

```bash
curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
source ~/.bashrc
nvm install 24
nvm alias default 24
node --version
```

The last command should print `v24.` followed by more digits. Use Node.js 24: it is the version the project is tested on. Newer versions such as 26 probably work, but they are not tested.

## Step 6: download BunBase and install its dependencies

Download the project into your Linux home folder. Do not use a Windows folder such as `/mnt/c/Users/...`: everything is many times slower there and automatic code reloading does not work.

```bash
cd ~
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install
```

`bun install` downloads a few hundred megabytes and can take a few minutes the first time. It ends with a line similar to `Checked 2004 installs across 2133 packages`. A line such as `Blocked 9 postinstalls` is also normal: the project only runs the install scripts of packages it trusts.

## Step 7 (optional): check that everything works

Before configuring the application, you can run Bun's quick test. It starts a test application, checks that sign-in, the API and the realtime connection work, and then removes everything it created:

```bash
bun run bun:smoke
```

If everything is fine, the last message is `Bun runtime smoke test passed.` Run it before step 8: once the application is configured, it refuses to run so it does not touch your configuration.

## Step 8: configure the application

BunBase does not use a `.env` file. Its configuration lives in a `config.yml` file, which the command below creates for you from the `config.example.yml` template:

```bash
cd ~/bunbase/packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
```

The first command should answer `Wrote .../config.yml for sqlite.` and the second `No problems found.` These commands only create `config.yml`, which is yours and stays out of version control: no project file changes, so updating BunBase later stays simple.

Always keep `--bun` in the `nocobase` commands: it is what makes Bun, not Node.js, run the application.

## Step 9: start BunBase

Still in `~/bunbase/packages/templates/app-template-default`:

```bash
bun --bun nocobase dev
```

The first time, it creates the database and the administrator user. When it is done, you see something like:

```text
  App dev server ready in 7.0s
  Local:     http://127.0.0.1:13000/main/
```

Copy the address on the `Local:` line and open it in your Windows browser (Chrome, Edge, Firefox...). WSL forwards that address to Windows automatically. If port 13000 is taken, BunBase uses the next free one, so always use the address shown on the `Local:` line.

Keep that terminal open while you use BunBase. The messages it prints, including level `40` ones (warnings), are normal.

## Step 10: sign in

On the sign-in screen, use the administrator created on the first start:

| Field             | Value                                          |
| ----------------- | ---------------------------------------------- |
| Username or email | `nocobase` (or the email `admin@nocobase.com`) |
| Password          | `admin123`                                     |

These come from the `users.initialAdmin` section of `config.yml` and only apply on the first start: once the database exists, editing `config.yml` does not change the password. If other people will be able to reach your BunBase, change the password in the application after signing in.

## Day to day

**Stop BunBase:** press `Ctrl+C` in the terminal where it is running.

**Start it again** (for example after restarting the computer): open Ubuntu and run

```bash
cd ~/bunbase/packages/templates/app-template-default
bun --bun nocobase dev
```

Your data is still there: it lives in the `storage` folder inside that folder (the database is the `storage/database.sqlite` file).

**Update to the latest BunBase:** stop BunBase and run

```bash
cd ~/bunbase
git fetch origin
git reset --hard origin/v3
bun install
cd packages/templates/app-template-default
bun --bun nocobase config check
```

Then start it again with `bun --bun nocobase dev`.

`git reset --hard` makes the project files exactly match the new version and discards any change made to them. Your data and configuration are not affected, because `config.yml` and the `storage` folder stay out of version control. Prefer it over `git pull`: it also works on old clones, from before Bun replaced pnpm, where `git pull` stops with messages about `bun.lock`, `pnpm-lock.yaml` or `package.json`. If you changed the BunBase code on purpose, save your changes first (for example with `git stash`).

**Back up your data:** stop BunBase and copy the configuration and the `storage` folder:

```bash
cd ~/bunbase/packages/templates/app-template-default
mkdir -p ~/bunbase-backup
cp -r config.yml storage ~/bunbase-backup/
```

**Start from scratch** (deleting all data): stop BunBase and run

```bash
cd ~/bunbase/packages/templates/app-template-default
rm -rf config.yml storage
```

Then go back to step 8.

## Troubleshooting

**`cp: cannot stat '.env.example': No such file or directory`**: BunBase does not use `.env`. Follow step 8, which creates `config.yml`.

**`Node.js 24 or later is required` during `bun install`**: the active `node` is too old. Run `nvm use 24` (or redo step 5) and check with `node --version`. If you would rather not install Node.js, Bun itself can answer to the name `node`:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
echo 'export PATH="$HOME/.bun-node:$PATH"' >> ~/.bashrc
source ~/.bashrc
```

In that mode `node --version` does not work; use `node -p process.version` to check.

**`bun: command not found` or `nvm: command not found` right after installing**: the terminal has not read the installer's changes yet. Run `source ~/.bashrc` or close and reopen Ubuntu.

**`config.yml already exists` when running `bun run bun:smoke`**: the quick test only runs before step 8. It is not needed once the application opens in the browser.

**`Already configured` when running `config init`**: the application is already configured; go on to step 9. To start over, see "Start from scratch" above.

**`git pull` or `git checkout` stop with `Your local changes ... would be overwritten`, `untracked working tree files would be overwritten` or `did not match any file(s) known to git`** (naming `bun.lock`, `pnpm-lock.yaml` or `package.json`): this happens on old clones, where earlier versions of this guide edited those files. Use the commands from the "Update" section, which do not depend on the state of those files.

**`@nocobase/db-sqlite is declared only in devDependencies` from `config check`**: the project is on an old version. Follow the "Update" section.

**The Windows browser cannot open the address**: check that the terminal printed the `Local:` line and is still open. Try replacing `127.0.0.1` with `localhost` in the address. If it still does not open, check in PowerShell with `wsl --list --verbose` that Ubuntu runs on WSL 2, and look for a `localhostForwarding=false` line in `C:\Users\<your user>\.wslconfig`; if there is one, remove it and run `wsl --shutdown`.

**Installation or startup hangs, or Ubuntu closes by itself**: memory may be running out. By default WSL uses half of the computer's RAM. Close heavy programs on Windows, or create `C:\Users\<your user>\.wslconfig` with the content below and run `wsl --shutdown`:

```ini
[wsl2]
memory=6GB
```

**Everything is very slow**: check with `pwd` that the project is under `/home/...` and not `/mnt/c/...`. If it is under `/mnt/c`, redo step 6 inside `~`.

If your problem is not listed here, open an issue in [BunBase Issues](https://github.com/pedroisoares/bunbase/issues) with the command you ran, the full error message and the output of `bun --version` and `node --version`.
