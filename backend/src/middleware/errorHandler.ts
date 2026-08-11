import { Request, Response, NextFunction } from 'express';
import { AppError } from '../utils/errors';

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ success: false, message: err.message });
  }

  // Prisma unique constraint violation
  if (typeof err === 'object' && err !== null && (err as any).code === 'P2002') {
    return res.status(409).json({
      success: false,
      message: `Duplicate value for field(s): ${(err as any).meta?.target?.join(', ')}`,
    });
  }

  // Prisma "record not found" on update/delete
  if (typeof err === 'object' && err !== null && (err as any).code === 'P2025') {
    return res.status(404).json({ success: false, message: 'Record not found' });
  }

  console.error('Unhandled error:', err);
  return res.status(500).json({ success: false, message: 'Internal server error' });
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.originalUrl} not found` });
}
