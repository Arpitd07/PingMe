import type { NextFunction, Request, Response } from 'express';

import { useCases } from '../composition-root.js';
import { handleErrorResponse } from '../utils/response-handler.js';

const authenticateToken = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const [scheme, accessToken] = req.headers.authorization?.split(' ') ?? [];
    const session =
      scheme === 'Bearer' && accessToken ? await useCases.authenticate({ accessToken }) : null;
    if (!session) return handleErrorResponse(res, 'Invalid token', {}, 401);
    req.session = session;
    next();
  } catch (error) {
    console.error('Error in authenticateToken:', error);
    handleErrorResponse(res, 'Failed to check the session', {}, 500);
  }
};

export { authenticateToken };
