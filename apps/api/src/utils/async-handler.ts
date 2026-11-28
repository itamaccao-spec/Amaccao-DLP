import type { NextFunction, Request, RequestHandler, Response } from 'express';

// Bọc hàm async để lỗi tự chuyển tới errorHandler.
export const asyncHandler =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req: Request, res: Response, next: NextFunction) => {
    fn(req, res).catch(next);
  };
