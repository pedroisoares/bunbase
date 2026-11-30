<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./.github/assets/brand/bunbase-logo-dark.svg">
    <img src="./.github/assets/brand/bunbase-logo-light.svg" width="340" alt="BunBase">
  </picture>
</h1>

<p align="center"><strong>NocoBase 3, chạy trên Bun.</strong></p>

[English](./README.md) | [Español](./README.es-ES.md) | [Français](./README.fr-FR.md) | [Deutsch](./README.de-DE.md) | [Português](./README.pt-BR.md) | [Русский](./README.ru-RU.md) | [Bahasa Indonesia](./README.id-ID.md) | Tiếng Việt | [简体中文](./README.zh-CN.md) | [繁體中文](./README.zh-TW.md) | [日本語](./README.ja-JP.md) | [한국어](./README.ko-KR.md)

BunBase là một bản fork cộng đồng của [NocoBase](https://github.com/nocobase/nocobase), nền tảng mã nguồn mở để xây dựng, vận hành và phát triển các hệ thống nghiệp vụ với AI. BunBase theo sát NocoBase 3 và điều chỉnh workspace, công cụ dòng lệnh cùng máy chủ ứng dụng để chạy trên runtime [Bun](https://bun.sh/).

> [!NOTE]
> BunBase là một dự án độc lập. Dự án không liên kết, không được chứng thực và không được duy trì bởi NocoBase Pte. Ltd. hay dự án Bun. "NocoBase" và "Bun" là tên thuộc về chủ sở hữu tương ứng, và ở đây chỉ được dùng để cho biết mã nguồn này đến từ đâu và chạy trên nền tảng nào.

## Vì sao chọn BunBase

- **Bun làm runtime.** Cài đặt workspace bằng `bun install`, chạy CLI bằng `bun --bun nocobase` và khởi động máy chủ ứng dụng trực tiếp từ mã nguồn TypeScript.
- **Cùng một nền tảng.** Phân quyền, workflow, tệp và kiến trúc plugin đều giữ nguyên từ NocoBase 3, vì vậy tài liệu của NocoBase vẫn áp dụng được.
- **Bám sát upstream.** Bản fork cố gắng giữ thay đổi ở mức nhỏ và theo kịp các bản phát hành của NocoBase, để các bản sửa lỗi và tính năng từ dự án gốc tiếp tục được đưa vào.

## Trạng thái

Hỗ trợ Bun đang được phát triển tích cực. Bun 1.4+ là trình quản lý gói, với `bun.lock` là lockfile duy nhất, và chạy toàn bộ stack: cài đặt workspace, CLI (`config`, `db`, `dev`, `build`, `start`), các công cụ phát triển, máy chủ ứng dụng trên `Bun.serve` và các bản triển khai production (Docker, pm2). CI kiểm tra điều này ở mỗi thay đổi bằng smoke test, các bộ kiểm thử của các gói chạy bằng Vitest trên Bun (trừ một vài gói được liệt kê) và bộ kiểm thử tích hợp của từng dialect cơ sở dữ liệu. Node.js 24+ vẫn là runtime tham chiếu và tiếp tục hoạt động: các bước kiểm tra chất lượng vẫn chạy trên đó. Chi tiết có trong [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Bắt đầu nhanh

Yêu cầu Bun 1.4+ và Git. Người dùng Windows nên dùng WSL. Các ví dụ này dùng SQLite nên không cần máy chủ cơ sở dữ liệu riêng.

> [!TIP]
> Bạn mới bắt đầu hoặc dùng Windows? [Hướng dẫn cài đặt từng bước trên WSL](./guides/install-wsl.md) (bằng tiếng Anh, cũng có [bằng tiếng Bồ Đào Nha](./guides/install-wsl.pt-BR.md)) trình bày mọi thứ, từ cài WSL và Ubuntu đến lần đăng nhập đầu tiên, kèm phần khắc phục sự cố.

```bash
git clone https://github.com/pedroisoares/bunbase.git
cd bunbase
bun install

cd packages/templates/app-template-default
bun --bun nocobase config init --dialect sqlite
bun --bun nocobase config check
bun --bun nocobase dev
```

`--bun` khiến Bun, thay vì `node` trong `PATH` của bạn, chạy CLI và các tiến trình mà nó khởi động, như Vite và máy chủ API. Các script cài đặt gọi `node` theo tên. Nếu `node` của bạn cũ hơn phiên bản 24 hoặc không có, hãy để Bun đảm nhận tên đó trước khi cài đặt:

```bash
mkdir -p ~/.bun-node && ln -sf "$(command -v bun)" ~/.bun-node/node
export PATH="$HOME/.bun-node:$PATH"
```

Để kiểm tra mọi thứ hoạt động trên Bun, chạy `bun run bun:smoke` tại thư mục gốc của repository: lệnh này khởi động template mặc định với SQLite và kiểm tra health, đăng nhập, API và WebSocket thời gian thực.

## Tài liệu

BunBase giữ nguyên kiến trúc và API của NocoBase, vì vậy [tài liệu NocoBase](https://docs.nocobase.com/) là hướng dẫn để xây dựng ứng dụng và plugin. Các ghi chú riêng cho Bun nằm trong [.agents/rules/bun-runtime.md](./.agents/rules/bun-runtime.md).

## Cộng đồng và đóng góp

- Báo cáo các vấn đề chỉ xảy ra trên Bun, hoặc trong bản fork này, qua [Issues của BunBase](https://github.com/pedroisoares/bunbase/issues).
- Báo cáo các vấn đề cũng xảy ra ở upstream trên Node.js qua [Issues của NocoBase](https://github.com/nocobase/nocobase/issues), và đặt câu hỏi chung trên [diễn đàn NocoBase](https://forum.nocobase.com/).

Chúng tôi hoan nghênh mọi đóng góp. Trước khi thay đổi repository này, hãy đọc [AGENTS.md](./AGENTS.md) và các hướng dẫn phát triển liên quan đến thay đổi của bạn.

## Giấy phép và ghi công

BunBase được phát triển dựa trên NocoBase, bản quyền thuộc NocoBase Pte. Ltd. Mã nguồn vẫn tuân theo [Thỏa thuận cấp phép NocoBase](./LICENSE.txt), trong đó các điều khoản dành cho Community Edition bao gồm [Apache License 2.0](./LICENSE-APACHE.txt). Các thông báo bản quyền và sở hữu trí tuệ trong mã nguồn, cũng như dòng ghi nhận NocoBase mà giấy phép yêu cầu trên giao diện ứng dụng, được giữ nguyên. Tên và logo BunBase chỉ áp dụng cho tài liệu của bản fork này.
