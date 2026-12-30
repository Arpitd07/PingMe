import express from 'express';

import { authenticateToken } from '../controllers/middleware-controller.js';
import * as user from '../controllers/user-controller.js';

const router = express.Router();

router.post('/signature', authenticateToken, user.signUpload);

export default router;
