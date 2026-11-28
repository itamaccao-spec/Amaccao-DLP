---
name: tao-module
description: Tạo một module backend mới (CRUD) trong apps/api theo đúng khuôn của dự án. Dùng khi người dùng nói "tạo module", "thêm API cho", "thêm chức năng quản lý ...".
---

# Tạo module backend mới

Lấy module mẫu `apps/api/src/modules/employees/` làm khuôn. Với module tên `<ten>` (số nhiều, tiếng Anh, ví dụ `departments`):

1. **Bảng DB**: thêm bảng vào `apps/api/src/db/schema.ts`, rồi chạy `npm run db:generate --workspace=apps/api` để sinh migration.
2. **Type dùng chung**: thêm interface vào `packages/shared/src/index.ts`.
3. **Tạo 6 file** trong `apps/api/src/modules/<ten>/`:
   - `<ten-so-it>.schema.ts` — zod schema cho create/update
   - `<ten-so-it>.repository.ts` — các hàm truy vấn bằng `db`
   - `<ten-so-it>.service.ts` — nghiệp vụ, ném `AppError` khi không tìm thấy hoặc sai nghiệp vụ
   - `<ten-so-it>.controller.ts` — đọc `req`, gọi service, trả bằng `ok()` / `created()`
   - `<ten-so-it>.routes.ts` — Router với GET list, GET :id, POST, PATCH :id, DELETE :id
   - `<ten-so-it>.test.ts` — mock repository, test từng route bằng supertest
4. **Đăng ký route** trong `apps/api/src/app.ts`: `app.use('/api/v1/<ten>', <ten>Router)`.
5. **Kiểm tra**: `npm run typecheck && npm test`. Chỉ báo xong khi cả hai chạy qua.

Không được: gọi `db` trong controller, trả JSON không theo `ApiResponse`, bỏ qua test.
