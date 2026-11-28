import { AppError } from '../../utils/app-error.js';
import { employeeRepository } from './employee.repository.js';
import type { CreateEmployeeDto, UpdateEmployeeDto } from './employee.schema.js';

// Nghiệp vụ: kiểm tra trùng mã, không tìm thấy... Không biết gì về HTTP request.
export const employeeService = {
  list() {
    return employeeRepository.findAll();
  },

  async get(id: number) {
    const employee = await employeeRepository.findById(id);
    if (!employee) throw new AppError(404, 'Không tìm thấy nhân viên');
    return employee;
  },

  async create(data: CreateEmployeeDto) {
    const existing = await employeeRepository.findByCode(data.code);
    if (existing) throw new AppError(409, `Mã nhân viên ${data.code} đã tồn tại`);
    return employeeRepository.create(data);
  },

  async update(id: number, data: UpdateEmployeeDto) {
    const employee = await employeeRepository.update(id, data);
    if (!employee) throw new AppError(404, 'Không tìm thấy nhân viên');
    return employee;
  },

  async remove(id: number) {
    const deleted = await employeeRepository.remove(id);
    if (!deleted) throw new AppError(404, 'Không tìm thấy nhân viên');
  },
};
