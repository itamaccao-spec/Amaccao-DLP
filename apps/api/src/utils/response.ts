import type { Response } from 'express';
import type { ApiResponse } from '@amaccao/shared';

export function ok<T>(res: Response, data: T) {
  const body: ApiResponse<T> = { success: true, data, error: null };
  return res.status(200).json(body);
}

export function created<T>(res: Response, data: T) {
  const body: ApiResponse<T> = { success: true, data, error: null };
  return res.status(201).json(body);
}
