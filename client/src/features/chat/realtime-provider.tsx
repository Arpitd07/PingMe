import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { io } from 'socket.io-client';
import type { Socket } from 'socket.io-client';
import { toast } from 'sonner';

import { useCurrentUser } from '@/features/auth/current-user';
import { API_URL, refreshAccessToken } from '@/lib/api-client';
import { readTokens } from '@/lib/session';
import type { Chat, ClientToServerEvents, ServerToClientEvents } from '@/types/api';

import { applyMessage, applySeen, CHATS_KEY, removeContact } from './chat-cache';
import { RealtimeContext } from './realtime-context';

// The typing flag is dropped if the "stopped typing" event never arrives.
const TYPING_TIMEOUT_MS = 4000;

type AppSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const createSocket = (): AppSocket =>
  io(API_URL, {
    autoConnect: false,
    // Read on every attempt, so a reconnect uses the renewed token.
    auth: send => send({ token: readTokens()?.accessToken }),
  });

export const RealtimeProvider = ({ children }: { children: ReactNode }) => {
  const queryClient = useQueryClient();
  const { id: myId } = useCurrentUser();
  const [socket] = useState(createSocket);
  const [onlineIds, setOnlineIds] = useState<ReadonlySet<string>>(new Set());
  const [typingIds, setTypingIds] = useState<ReadonlySet<string>>(new Set());
  const [isReconnecting, setIsReconnecting] = useState(false);

  useEffect(() => {
    const typingTimers = new Map<string, number>();
    let hasRetriedToken = false;

    const setTyping = (userId: string, isTyping: boolean) => {
      window.clearTimeout(typingTimers.get(userId));
      if (isTyping)
        typingTimers.set(
          userId,
          window.setTimeout(() => setTyping(userId, false), TYPING_TIMEOUT_MS),
        );
      setTypingIds(current => {
        const next = new Set(current);
        if (isTyping) next.add(userId);
        else next.delete(userId);
        return next;
      });
    };

    const reconnectWithNewToken = () => {
      refreshAccessToken()
        .then(refreshed => {
          if (refreshed) socket.connect();
        })
        .catch((error: unknown) => console.error('Could not renew the session:', error));
    };

    socket.on('connect', () => {
      hasRetriedToken = false;
      setIsReconnecting(false);
      // Catch up on anything sent while disconnected.
      void queryClient.invalidateQueries();
    });
    socket.on('connect_error', error => {
      setIsReconnecting(true);
      if (error.message !== 'unauthorized' || hasRetriedToken) return;
      hasRetriedToken = true;
      reconnectWithNewToken();
    });
    socket.on('disconnect', reason => {
      setIsReconnecting(true);
      // The server closed it, which Socket.IO does not retry: the session may have been revoked.
      if (reason === 'io server disconnect') reconnectWithNewToken();
    });
    socket.on('message:new', message => {
      setTyping(message.senderId, false);
      applyMessage(queryClient, message, myId);
    });
    socket.on('message:seen', event => applySeen(queryClient, event, myId));
    socket.on('presence:update', userIds => {
      setOnlineIds(new Set(userIds));
      const chats = queryClient.getQueryData<Chat[]>(CHATS_KEY);
      const known = new Set([myId, ...(chats ?? []).map(chat => chat.user.id)]);
      // Someone who signed up after the list was loaded.
      if (chats && userIds.some(userId => !known.has(userId)))
        void queryClient.invalidateQueries({ queryKey: CHATS_KEY });
    });
    socket.on('typing', ({ userId, isTyping }) => setTyping(userId, isTyping));
    socket.on('user:deleted', ({ userId }) => {
      const gone = removeContact(queryClient, userId);
      // Say why, so a conversation you had does not just vanish.
      if (gone?.lastMessage) toast(`${gone.user.fullName} deleted their account`);
    });
    socket.connect();

    return () => {
      typingTimers.forEach(timer => window.clearTimeout(timer));
      socket.off();
      socket.disconnect();
    };
  }, [socket, queryClient, myId]);

  const sendTyping = (to: string, isTyping: boolean) => {
    if (socket.connected) socket.emit('typing', { to, isTyping });
  };

  return (
    <RealtimeContext value={{ onlineIds, typingIds, isReconnecting, sendTyping }}>
      {children}
    </RealtimeContext>
  );
};
