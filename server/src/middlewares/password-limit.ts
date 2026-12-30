import { rateLimit } from 'express-rate-limit';

import { handleErrorResponse } from '../utils/response-handler.js';

/** Slows password guessing. Every route that checks a password shares this one allowance. */
export const passwordLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  handler: (_req, res) =>
    handleErrorResponse(
      res,
      'Too many attempts, try again later',
      { outcome: 'rate-limited' },
      429,
    ),
});
