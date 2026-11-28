# AMACCAO Starter — luật chơi cho AI

Đây là repo mẫu của AMACCAO. Đọc kỹ file này trước khi viết code.

## Stack

- Backend: Node.js 20 + Express + TypeScript, ORM Drizzle, PostgreSQL 16 (`apps/api`)
- Frontend: React 18 + Vite + TypeScript (`apps/web`)
- Type dùng chung FE/BE: `packages/shared`
- Test: Vitest (+ Supertest cho API)

## Lệnh hay dùng

- Cài đặt: `npm install`
- Bật database: `npm run db:up` (cần Docker)
- Chạy migration: `npm run db:migrate`
- Chạy dev: `npm run dev:api` và `npm run dev:web`
- Kiểm tra trước khi commit: `npm run typecheck && npm test`

## Cấu trúc

- Backend chia theo module: `apps/api/src/modules/<ten-module>/`
  - `*.routes.ts` → khai báo URL
  - `*.controller.ts` → nhận request, trả response (không truy vấn DB)
  - `*.service.ts` → nghiệp vụ
  - `*.repository.ts` → truy vấn DB (nơi DUY NHẤT dùng `db`)
  - `*.schema.ts` → validate đầu vào bằng zod
  - `*.test.ts` → test
- Bảng DB khai báo trong `apps/api/src/db/schema.ts`
- Frontend chia theo tính năng: `apps/web/src/features/<ten>/`
- Frontend chỉ gọi backend qua `apps/web/src/services/api.ts`

## Quy tắc API

- Tiền tố `/api/v1`, danh từ số nhiều (`/employees`)
- Response luôn có dạng `ApiResponse<T>` trong `packages/shared`: `{ success, data, error }`
- Dùng helper `ok()` / `created()` trong `apps/api/src/utils/response.ts`
- Lỗi nghiệp vụ: `throw new AppError(404, 'Không tìm thấy nhân viên')`

## Quy tắc chung

- Giao diện và thông báo lỗi bằng tiếng Việt; tên biến, hàm bằng tiếng Anh
- Mỗi API mới phải có test
- Không sửa file migration cũ trong `apps/api/drizzle/`; đổi schema xong thì chạy `npm run db:generate --workspace=apps/api`
- Không commit `.env`, mật khẩu hay token
- Làm từng bước nhỏ, mỗi bước chạy được và có test
- Commit theo Conventional Commits: `feat(module): ...`, `fix(module): ...`

## Skill có sẵn

- `.claude/skills/tao-module` — tạo module backend mới
- `.claude/skills/tao-trang` — tạo trang frontend mới
