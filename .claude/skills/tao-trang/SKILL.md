---
name: tao-trang
description: Tạo một trang/tính năng frontend mới trong apps/web theo khuôn của dự án. Dùng khi người dùng nói "tạo trang", "thêm màn hình", "làm giao diện cho ...".
---

# Tạo trang frontend mới

Lấy `apps/web/src/features/employees/` làm khuôn. Với tính năng `<ten>`:

1. Thêm hàm gọi API vào `apps/web/src/services/api.ts` (dùng type từ `@amaccao/shared`).
2. Tạo thư mục `apps/web/src/features/<ten>/` gồm:
   - `use<Ten>.ts` — hook tải dữ liệu, có trạng thái `loading` / `error`
   - `<Ten>Page.tsx` — component trang
3. Dùng component chung trong `apps/web/src/components/ui/` (Button, Card...). Thiếu thì tạo thêm ở đó, không tạo trùng.
4. Thêm mục vào menu trong `apps/web/src/App.tsx`.
5. Chữ trên giao diện bằng tiếng Việt. Màu chính là xanh AMACCAO (biến `--color-primary` trong `styles.css`).
6. Kiểm tra: `npm run typecheck && npm run build --workspace=apps/web`.
