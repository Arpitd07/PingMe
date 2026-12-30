import express from 'express';

import * as auth from '../controllers/auth-controller.js';
import { authenticateToken } from '../controllers/middleware-controller.js';
import { passwordLimit } from '../middlewares/password-limit.js';

const router = express.Router();

router.post('/signup', passwordLimit, auth.signUp);
router.post('/login', passwordLimit, auth.logIn);
router.post('/refresh', auth.refreshSession);
router.post('/logout', authenticateToken, auth.logOut);

export default router;
