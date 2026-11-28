# ADR 0001: Chọn stack công nghệ

- Ngày: 2026-11-28
- Trạng thái: Đã chấp nhận

## Bối cảnh

Cần một stack thống nhất cho các app nội bộ AMACCAO (HRM, báo cáo công việc, vật tư), dễ học, có cộng đồng lớn, AI hỗ trợ tốt.

## Quyết định

- React + Vite cho frontend
- Node.js + Express + TypeScript cho backend
- PostgreSQL + Drizzle ORM cho database
- Monorepo với npm workspaces

## Hệ quả

- Một ngôn ngữ (TypeScript) cho cả FE và BE, dùng chung type
- Drizzle sinh migration SQL rõ ràng, dễ đọc
- Cần Docker để chạy PostgreSQL ở máy dev
