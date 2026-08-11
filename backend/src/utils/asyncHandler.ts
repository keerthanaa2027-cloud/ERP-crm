import { Request, Response, NextFunction, RequestHandler } from 'express';

// Wraps an async controller so any thrown error / rejected promise
// gets forwarded to Express's error handler instead of crashing the process.
export const asyncHandler =
  (fn: (req: Request, res: Response, next: NextFunction) => Promise<any>): RequestHandler =>
  (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
