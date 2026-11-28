import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import type { ApiResponse } from '@amaccao/shared';
import { AppError } from '../utils/app-error.js';

export const notFound: RequestHandler = (req, res) => {
  const body: ApiResponse<null> = {
    success: false,
    data: null,
    error: { message: `Không tìm thấy đường dẫn ${req.method} ${req.path}` },
  };
  res.status(404).json(body);
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let status = 500;
  let message = 'Lỗi hệ thống, vui lòng thử lại sau';
  let details: unknown;

  if (err instanceof ZodError) {
    status = 400;
    message = 'Dữ liệu không hợp lệ';
    details = err.flatten().fieldErrors;
  } else if (err instanceof AppError) {
    status = err.statusCode;
    message = err.message;
    details = err.details;
  } else {
    console.error(err);
  }

  const body: ApiResponse<null> = { success: false, data: null, error: { message, details } };
  res.status(status).json(body);
};
