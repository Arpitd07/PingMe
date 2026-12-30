import './config/load-env.js';

import cors from 'cors';
import express from 'express';
import helmet from 'helmet';

import { config } from './config/env.js';
import { errorHandler } from './middlewares/error-handler.js';
import authRouter from './routes/auth.js';
import chatRouter from './routes/chat.js';
import uploadRouter from './routes/upload.js';
import userRouter from './routes/user.js';

const app = express();

// Behind a host's proxy, so rate limiting sees the client's address rather than the proxy's.
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.webOrigins }));
app.use(express.json());

app.get('/healthz', (_req, res) => {
  res.json({ ok: true });
});
app.use('/auth', authRouter);
app.use('/chats', chatRouter);
app.use('/uploads', uploadRouter);
app.use('/users', userRouter);

app.use(errorHandler);

export default app;
