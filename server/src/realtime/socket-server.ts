import type { Server as HttpServer } from 'node:http';

import { Server } from 'socket.io';

import { parseUserId } from '../domain/ids.js';
import type { MessageId, UserId } from '../domain/ids.js';
import type { Message } from '../domain/messages.js';
import type { RealtimePublisher } from '../domain/ports.js';
import type { SignedInSession } from '../use-cases/authenticate.js';

interface ServerToClientEvents {
  'message:new': (message: Message) => void;
  'message:seen': (event: { readerId: UserId; senderId: UserId; upToId: MessageId }) => void;
  'presence:update': (onlineUserIds: UserId[]) => void;
  typing: (event: { userId: UserId; isTyping: boolean }) => void;
  'user:deleted': (event: { userId: UserId }) => void;
  'user:purged': (event: { userId: UserId }) => void;
}

interface ClientToServerEvents {
  // `unknown` because anything a browser sends is unchecked until narrowed.
  typing: (event: unknown) => void;
}

interface SocketData {
  userId: UserId;
  sessionId: string;
}

const userRoom = (userId: UserId) => `user:${userId}`;
const sessionRoom = (sessionId: string) => `session:${sessionId}`;

const parseTyping = (event: unknown): { to: UserId; isTyping: boolean } | null => {
  if (typeof event !== 'object' || event === null) return null;
  if (!('to' in event) || !('isTyping' in event)) return null;
  const to = parseUserId(event.to);
  return to ? { to, isTyping: event.isTyping === true } : null;
};

/**
 * Presence and rooms live in this process's memory, so this runs as a single instance. Running
 * several needs the Socket.IO Redis adapter and a shared presence store.
 */
export const createRealtime = () => {
  const io = new Server<
    ClientToServerEvents,
    ServerToClientEvents,
    Record<string, never>,
    SocketData
  >({ serveClient: false });

  // A user can have several tabs open; they are online until the last one closes.
  const socketCounts = new Map<UserId, number>();
  const broadcastPresence = () => io.emit('presence:update', [...socketCounts.keys()]);

  const publisher: RealtimePublisher = {
    // The sender's own room keeps their other tabs and devices in step.
    messageCreated: message => {
      io.to([userRoom(message.receiverId), userRoom(message.senderId)]).emit(
        'message:new',
        message,
      );
    },
    messagesSeen: event => {
      io.to([userRoom(event.senderId), userRoom(event.readerId)]).emit('message:seen', event);
    },
    sessionEnded: ({ sessionId }) => {
      io.in(sessionRoom(sessionId)).disconnectSockets(true);
    },
    // Every user is everyone's contact, so everyone hears about it.
    accountDeleted: ({ userId }) => {
      io.in(userRoom(userId)).disconnectSockets(true);
      io.emit('user:deleted', { userId });
    },
    accountPurged: ({ userId }) => {
      io.emit('user:purged', { userId });
    },
  };

  const attach = ({
    server,
    origins,
    authenticate,
  }: {
    server: HttpServer;
    origins: string[];
    authenticate: (input: { accessToken: string }) => Promise<SignedInSession | null>;
  }) => {
    io.use((socket, next) => {
      const token: unknown = socket.handshake.auth.token;
      const signIn = async () => {
        const session =
          typeof token === 'string' ? await authenticate({ accessToken: token }) : null;
        if (!session) return next(new Error('unauthorized'));
        socket.data.userId = session.account.id;
        socket.data.sessionId = session.sessionId;
        next();
      };
      signIn().catch((error: unknown) => {
        console.error('Error in socket authentication:', error);
        next(new Error('server-error'));
      });
    });

    io.on('connection', socket => {
      const { userId, sessionId } = socket.data;
      void socket.join([userRoom(userId), sessionRoom(sessionId)]);
      socketCounts.set(userId, (socketCounts.get(userId) ?? 0) + 1);
      broadcastPresence();

      socket.on('typing', event => {
        const typing = parseTyping(event);
        if (!typing) return;
        socket.to(userRoom(typing.to)).emit('typing', { userId, isTyping: typing.isTyping });
      });

      socket.on('disconnect', () => {
        const remaining = (socketCounts.get(userId) ?? 1) - 1;
        if (remaining > 0) socketCounts.set(userId, remaining);
        else socketCounts.delete(userId);
        broadcastPresence();
      });
    });

    io.attach(server, { cors: { origin: origins } });
  };

  return { publisher, attach, close: () => io.close() };
};
