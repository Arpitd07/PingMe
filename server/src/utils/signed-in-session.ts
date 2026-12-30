import type { Request } from 'express';

import type { SignedInSession } from '../use-cases/authenticate.js';

/** Only for handlers mounted behind authenticateToken. */
export const sessionOf = (req: Request): SignedInSession => {
  if (!req.session) throw new Error('Route is missing authenticateToken');
  return req.session;
};
