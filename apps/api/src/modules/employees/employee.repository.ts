import { eq, desc } from 'drizzle-orm';
import { db } from '../../db/client.js';
import { employees } from '../../db/schema.js';
import type { CreateEmployeeDto, UpdateEmployeeDto } from './employee.schema.js';

type EmployeeRow = typeof employees.$inferSelect;

// Nơi DUY NHẤT trong module được truy vấn database.
export const employeeRepository = {
  findAll() {
    return db.select().from(employees).orderBy(desc(employees.createdAt));
  },

  async findById(id: number): Promise<EmployeeRow | null> {
    const rows = await db.select().from(employees).where(eq(employees.id, id));
    return rows[0] ?? null;
  },

  async findByCode(code: string): Promise<EmployeeRow | null> {
    const rows = await db.select().from(employees).where(eq(employees.code, code));
    return rows[0] ?? null;
  },

  async create(data: CreateEmployeeDto) {
    const rows = await db.insert(employees).values(data).returning();
    return rows[0];
  },

  async update(id: number, data: UpdateEmployeeDto): Promise<EmployeeRow | null> {
    const rows = await db.update(employees).set(data).where(eq(employees.id, id)).returning();
    return rows[0] ?? null;
  },

  async remove(id: number) {
    const rows = await db.delete(employees).where(eq(employees.id, id)).returning();
    return rows.length > 0;
  },
};
