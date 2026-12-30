import type { NextFunction, Request, Response } from 'express';

import { handleErrorResponse } from '../utils/response-handler.js';

// Express's last-resort handler: anything a route or middleware passed to next(err).
export const errorHandler = (
  err: Error & { type?: string },
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (res.headersSent) return next(err);
  if (err.type === 'entity.too.large')
    return handleErrorResponse(res, 'Request body too large', {}, 413);
  if (err.type === 'entity.parse.failed') return handleErrorResponse(res, 'Invalid JSON', {}, 400);
  console.error(`Error in ${req.method} ${req.originalUrl}:`, err);
  handleErrorResponse(res, 'Something went wrong', {}, 500);
};
