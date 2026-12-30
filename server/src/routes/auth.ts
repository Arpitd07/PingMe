import express from 'express';
import { rateLimit } from 'express-rate-limit';

import * as auth from '../controllers/auth-controller.js';
import { authenticateToken } from '../controllers/middleware-controller.js';
import { handleErrorResponse } from '../utils/response-handler.js';

// Slows password guessing.
const credentialLimit = rateLimit({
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

const router = express.Router();

router.post('/signup', credentialLimit, auth.signUp);
router.post('/login', credentialLimit, auth.logIn);
router.post('/refresh', auth.refreshSession);
router.post('/logout', authenticateToken, auth.logOut);

export default router;
