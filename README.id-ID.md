<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, berjalan di Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | Bahasa Indonesia | [Tiếng Việt](./README.vi-VN.md) | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase adalah fork komunitas dari [NocoBase](https://github.com/nocobase/nocobase), platform open source untuk membangun, menjalankan, dan mengembangkan sistem bisnis dengan AI. BunBase mengikuti NocoBase 3 dan menyesuaikan workspace, alat baris perintah, serta server aplikasi agar berjalan di runtime [Bun](https://bun.sh/).

> [!NOTE]
> BunBase adalah proyek independen. Proyek ini tidak berafiliasi dengan, tidak didukung, dan tidak dikelola oleh NocoBase Pte. Ltd. maupun proyek Bun. "NocoBase" dan "Bun" adalah nama milik pemiliknya masing-masing dan di sini hanya digunakan untuk menjelaskan asal kode ini dan runtime tempatnya berjalan.

## Mengapa BunBase

- **Bun sebagai runtime.** Pasang workspace dengan `bun install`, jalankan CLI dengan `bun --bun nocobase`, dan mulai server aplikasi langsung dari sumber TypeScript-nya.
- **Fondasi yang sama.** Izin, workflow, file, dan arsitektur plugin berasal dari NocoBase 3 tanpa perubahan, sehingga dokumentasinya tetap berlaku.
- **Dekat dengan upstream.** Fork ini berupaya menjaga perubahannya tetap kecil dan mengikuti rilis NocoBase, agar perbaikan dan fitur dari proyek aslinya terus masuk.

## Status

Dukungan Bun sedang aktif dikembangkan. Bun 1.4+ adalah package manager, dengan `bun.lock` sebagai satu-satunya lockfile, dan menjalankan seluruh stack: instalasi workspace, CLI (`config`, `db`, `dev`, `build`, `start`), alat pengembangan, server aplikasi di atas `Bun.serve`, dan deployment produksi (Docker, pm2). CI memeriksanya pada setiap perubahan dengan smoke test, rangkaian pengujian paket dengan Vitest di Bun (kecuali beberapa paket yang terdaftar), dan rangkaian pengujian integrasi setiap dialek basis data. Node.js 24+ tetap menjadi runtime acuan dan tetap berfungsi: pemeriksaan kualitas masih berjalan di atasnya. Detailnya ada di [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Mulai Cepat

Memerlukan Bun 1.4+ dan Git. Pengguna Windows sebaiknya memakai WSL. Contoh ini menggunakan SQLite, jadi tidak perlu server database terpisah.

> [!TIP]
> Baru mulai atau memakai Windows? [Panduan instalasi langkah demi langkah di WSL](./guides/install-wsl.md) (dalam bahasa Inggris, juga [dalam bahasa Portugis](./guides/install-wsl.pt-BR.md)) membahas semuanya, dari memasang WSL dan Ubuntu hingga masuk pertama kali, dan dilengkapi bagian pemecahan masalah.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` membuat Bun, bukan `node` di `PATH` Anda, yang menjalankan CLI beserta proses yang dimulainya, seperti Vite dan server API. Skrip instalasi memanggil `node` berdasarkan namanya. Jika `node` Anda lebih lama dari versi 24 atau tidak ada, biarkan Bun menjawab nama tersebut sebelum memasang:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Untuk memastikan semuanya berjalan di Bun, jalankan `bun run bun:smoke` dari root repositori: skrip ini menjalankan template bawaan dengan SQLite dan memeriksa health, login, API, serta WebSocket realtime.

## Dokumentasi

BunBase mempertahankan arsitektur dan API NocoBase, jadi [dokumentasi NocoBase](https://docs.nocobase.com/) adalah panduan untuk membangun aplikasi dan plugin. Catatan khusus Bun ada di [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Komunitas dan Kontribusi

- Laporkan masalah yang hanya terjadi di Bun, atau di fork ini, melalui [Issues BunBase](https://github.com/pedroisoares/bunbase/issues).
- Laporkan masalah yang juga terjadi di upstream pada Node.js melalui [Issues NocoBase](https://github.com/nocobase/nocobase/issues), dan ajukan pertanyaan umum di [forum NocoBase](https://forum.nocobase.com/).

Kontribusi sangat diterima. Sebelum mengubah repositori ini, baca [AGENTS.md](./AGENTS.md) dan petunjuk pengembangan yang relevan dengan perubahan Anda.

## Lisensi dan Atribusi

BunBase diturunkan dari NocoBase, hak cipta NocoBase Pte. Ltd. Kodenya tetap berada di bawah [Perjanjian Lisensi NocoBase](./LICENSE.txt), yang ketentuan Community Edition-nya mencakup [Apache License 2.0](./LICENSE-APACHE.txt). Pemberitahuan hak cipta dan kekayaan intelektual di dalam kode, serta pernyataan NocoBase yang diwajibkan lisensi di antarmuka aplikasi, dipertahankan apa adanya. Nama dan logo BunBase hanya berlaku untuk dokumentasi fork ini.
