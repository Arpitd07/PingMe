import express from 'express';

import * as chat from '../controllers/chat-controller.js';
import { authenticateToken } from '../controllers/middleware-controller.js';

const router = express.Router();

router.get('/', authenticateToken, chat.listChats);
router.get('/:userId/messages', authenticateToken, chat.listMessages);
router.post('/:userId/messages', authenticateToken, chat.sendMessage);
router.post('/:userId/seen', authenticateToken, chat.markSeen);

export default router;
