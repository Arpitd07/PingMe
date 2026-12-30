import type { SignedInSession } from '../use-cases/authenticate.js';

declare global {
  namespace Express {
    interface Request {
      /** Set by authenticateToken. */
      session?: SignedInSession;
    }
  }
}
