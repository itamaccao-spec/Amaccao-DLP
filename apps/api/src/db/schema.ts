import { pgTable, serial, varchar, timestamp } from 'drizzle-orm/pg-core';

// Khai báo bảng. Sửa xong chạy: npm run db:generate --workspace=apps/api
export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 20 }).notNull().unique(),
  fullName: varchar('full_name', { length: 150 }).notNull(),
  email: varchar('email', { length: 150 }),
  department: varchar('department', { length: 100 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});
