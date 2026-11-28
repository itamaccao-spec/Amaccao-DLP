# AMACCAO Starter

Repo mẫu chuẩn cho các app nội bộ AMACCAO: **React + Node.js (Express) + PostgreSQL**, tổ chức theo kiểu monorepo, có sẵn CLAUDE.md, skill cho AI và CI trên GitHub.

## Cấu trúc

```
amaccao-starter/
├── .github/workflows/ci.yml   # GitHub tự chạy typecheck + test + build
├── .claude/skills/            # skill cho AI: tao-module, tao-trang
├── .vscode/                   # extension gợi ý + format khi lưu
├── CLAUDE.md                  # luật chơi của dự án cho AI
├── docs/spec, docs/adr        # đặc tả tính năng, quyết định kiến trúc
├── apps/
│   ├── api/                   # BACKEND (Express + Drizzle)
│   │   ├── drizzle/           # file migration SQL (sinh tự động)
│   │   ├── requests/          # file .http để test API trong VSCode
│   │   └── src/
│   │       ├── config/        # biến môi trường
│   │       ├── db/            # khai báo bảng + kết nối DB
│   │       ├── middlewares/   # xử lý lỗi
│   │       ├── modules/       # mỗi tính năng một thư mục
│   │       │   └── employees/ # routes → controller → service → repository
│   │       └── utils/
│   └── web/                   # FRONTEND (React + Vite)
│       └── src/
│           ├── components/ui/ # Button, Card dùng chung
│           ├── features/      # mỗi tính năng một thư mục
│           └── services/api.ts# nơi duy nhất gọi backend
├── packages/shared/           # type dùng chung FE/BE
├── docker-compose.yml         # PostgreSQL
└── .env.example
```

## Chạy lần đầu (Windows)

Cần cài: Node.js 20+, Git, Docker Desktop, VSCode.

```powershell
cd D:\CODER\amaccao-starter
npm install
copy .env.example .env
npm run db:up        # bật PostgreSQL bằng Docker
npm run db:migrate   # tạo bảng
npm run dev          # chạy cả API và web
```

- Web: http://localhost:5173
- API: http://localhost:4100/api/v1/health
- Test API: mở `apps/api/requests/employees.http` và bấm **Send Request**

## Đưa lên GitHub

```powershell
git init
git add .
git commit -m "chore: khởi tạo repo mẫu"
gh repo create amaccao-starter --private --source=. --push
```

Sau đó trên GitHub: **Settings → Branches → Add rule** cho `main`, bật _Require a pull request_ và _Require status checks_ (chọn job `check`).

## Quy trình làm một tính năng

```powershell
git checkout -b feature/phong-ban
# Mở Claude trong VSCode: "Dùng skill tao-module để tạo module departments"
npm run typecheck
npm test
git add .
git commit -m "feat(departments): thêm API quản lý phòng ban"
git push -u origin feature/phong-ban
gh pr create --fill
```

Chờ CI xanh rồi merge vào `main`.

## Lệnh

| Lệnh                                       | Tác dụng                               |
| ------------------------------------------ | -------------------------------------- |
| `npm run dev`                              | Chạy API + web                         |
| `npm test`                                 | Chạy test                              |
| `npm run typecheck`                        | Kiểm tra lỗi TypeScript                |
| `npm run build`                            | Build bản production                   |
| `npm run db:up`                            | Bật PostgreSQL                         |
| `npm run db:migrate`                       | Áp migration vào DB                    |
| `npm run db:generate --workspace=apps/api` | Sinh migration sau khi sửa `schema.ts` |
