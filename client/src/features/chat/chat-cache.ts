import type { QueryClient } from '@tanstack/react-query';

import {
  applyMessageToChats,
  applySeenToChats,
  markDeletedInChats,
  markPagesSeen,
  peerOf,
  upsertMessage,
} from '@/lib/message-cache';
import type { MessagePages } from '@/lib/message-cache';
import type { Chat, Message, SeenEvent } from '@/types/api';

const CHATS_KEY = ['chats'];
const messagesKey = (peerId: string) => ['messages', peerId];

const applyMessage = (queryClient: QueryClient, message: Message, myId: string) => {
  const peerId = peerOf(message, myId);
  const queryKey = messagesKey(peerId);
  const isFetching = queryClient.getQueryState(queryKey)?.fetchStatus === 'fetching';
  queryClient.setQueryData<MessagePages>(queryKey, data => data && upsertMessage(data, message));
  // A request already in flight may have been answered before this message existed.
  if (isFetching) void queryClient.invalidateQueries({ queryKey });

  const chats = queryClient.getQueryData<Chat[]>(CHATS_KEY);
  if (!chats?.some(chat => chat.user.id === peerId)) {
    void queryClient.invalidateQueries({ queryKey: CHATS_KEY });
    return;
  }
  queryClient.setQueryData<Chat[]>(
    CHATS_KEY,
    data => data && applyMessageToChats(data, message, myId),
  );
};

const applySeen = (queryClient: QueryClient, event: SeenEvent, myId: string) => {
  const peerId = event.readerId === myId ? event.senderId : event.readerId;
  queryClient.setQueryData<MessagePages>(
    messagesKey(peerId),
    data => data && markPagesSeen(data, event),
  );
  queryClient.setQueryData<Chat[]>(CHATS_KEY, data => data && applySeenToChats(data, event, myId));
};

const markContactDeleted = (queryClient: QueryClient, userId: string) => {
  queryClient.setQueryData<Chat[]>(CHATS_KEY, data => data && markDeletedInChats(data, userId));
};

/** Drops an erased user's chat and conversation. */
const removeContact = (queryClient: QueryClient, userId: string) => {
  queryClient.setQueryData<Chat[]>(
    CHATS_KEY,
    data => data && data.filter(chat => chat.user.id !== userId),
  );
  queryClient.removeQueries({ queryKey: messagesKey(userId) });
};

export { applyMessage, applySeen, CHATS_KEY, markContactDeleted, messagesKey, removeContact };
