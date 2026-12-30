import express from 'express';

import { authenticateToken } from '../controllers/middleware-controller.js';
import * as user from '../controllers/user-controller.js';
import { passwordLimit } from '../middlewares/password-limit.js';

const router = express.Router();

router.get('/me', authenticateToken, user.getMe);
router.patch('/me', authenticateToken, user.updateMe);
router.delete('/me', passwordLimit, authenticateToken, user.deleteMe);

export default router;
