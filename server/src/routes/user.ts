import express from 'express';

import { authenticateToken } from '../controllers/middleware-controller.js';
import * as user from '../controllers/user-controller.js';

const router = express.Router();

router.get('/me', authenticateToken, user.getMe);
router.patch('/me', authenticateToken, user.updateMe);

export default router;
