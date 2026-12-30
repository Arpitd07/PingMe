import './config/load-env.js';

import { createServer } from 'node:http';

import mongoose from 'mongoose';

import app from './app.js';
import { realtime, useCases } from './composition-root.js';
import { config } from './config/env.js';
import { connectToDatabase } from './database.js';

const SHUTDOWN_TIMEOUT_MS = 10_000;
const PURGE_INTERVAL_MS = 60 * 60 * 1000;

// No cron is needed: what is due is read from the database, so a run missed while the server was
// down or asleep happens at the next start.
const purgeDeletedAccounts = async () => {
  try {
    const { purgedIds, failures } = await useCases.purgeDeletedAccounts();
    if (purgedIds.length) console.log(`Erased ${purgedIds.length} deleted account(s)`);
    failures.forEach(({ userId, error }) =>
      console.error(`Could not erase account ${userId}, trying again next run:`, error),
    );
  } catch (error) {
    console.error('Error purging deleted accounts:', error);
  }
};

const startServer = async () => {
  await connectToDatabase({ uri: config.mongoUri, dbName: config.mongoDb });

  const server = createServer(app);
  realtime.attach({ server, origins: config.webOrigins, authenticate: useCases.authenticate });
  server.listen(config.port, () => console.log(`Server listening on port ${config.port}`));

  void purgeDeletedAccounts();
  setInterval(() => void purgeDeletedAccounts(), PURGE_INTERVAL_MS);
};

const shutdown = async (signal: string) => {
  console.warn(`${signal} received. Shutting down gracefully...`);
  setTimeout(() => process.exit(1), SHUTDOWN_TIMEOUT_MS).unref();
  // Closing Socket.IO also closes the HTTP server it is attached to.
  await realtime.close();
  await mongoose.disconnect();
  process.exit(0);
};

process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

startServer().catch((error: unknown) => {
  console.error('Server startup aborted:', error);
  process.exit(1);
});
