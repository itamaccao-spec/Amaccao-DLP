// Lỗi nghiệp vụ có mã HTTP. Ném ở service, errorHandler sẽ trả về cho client.
export class AppError extends Error {
  constructor(
    public statusCode: number,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}
