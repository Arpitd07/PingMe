/** Pure updates to cached chats and message pages. A message may arrive twice: apply is safe. */
import type { Chat, Message, MessagePage, SeenEvent } from '@/types/api';

export interface MessagePages {
  /** Newest page first, as the infinite query loads them. */
  pages: MessagePage[];
  pageParams: unknown[];
}

const peerOf = (message: Message, myId: string) =>
  message.senderId === myId ? message.receiverId : message.senderId;

const flattenPages = ({ pages }: MessagePages): Message[] =>
  pages.toReversed().flatMap(page => page.messages);

const upsertMessage = (data: MessagePages, message: Message): MessagePages => {
  const exists = data.pages.some(page => page.messages.some(({ id }) => id === message.id));
  const pages = data.pages.map((page, index) => {
    if (exists)
      return {
        ...page,
        messages: page.messages.map(current =>
          // The reply to a send can arrive after the "seen" event, carrying the older flag.
          current.id === message.id ? { ...message, seen: current.seen || message.seen } : current,
        ),
      };
    return index === 0 ? { ...page, messages: [...page.messages, message] } : page;
  });
  return { ...data, pages };
};

// Ids are fixed-length and increase with time, so comparing them orders messages.
const isCovered = (message: Message, { senderId, upToId }: SeenEvent) =>
  message.senderId === senderId && message.id <= upToId;

const markPagesSeen = (data: MessagePages, event: SeenEvent): MessagePages => ({
  ...data,
  pages: data.pages.map(page => ({
    ...page,
    messages: page.messages.map(message =>
      isCovered(message, event) && !message.seen ? { ...message, seen: true } : message,
    ),
  })),
});

const applyMessageToChats = (chats: Chat[], message: Message, myId: string): Chat[] => {
  const peerId = peerOf(message, myId);
  const chat = chats.find(({ user }) => user.id === peerId);
  const last = chat?.lastMessage;
  // Already applied, or older than what the list shows.
  if (!chat || last?.id === message.id || (last && last.createdAt > message.createdAt))
    return chats;
  const incoming = message.senderId !== myId && !message.seen;
  const updated = {
    ...chat,
    lastMessage: message,
    unreadCount: chat.unreadCount + (incoming ? 1 : 0),
  };
  return [updated, ...chats.filter(other => other !== chat)];
};

const applySeenToChats = (chats: Chat[], event: SeenEvent, myId: string): Chat[] =>
  chats.map(chat => {
    const { readerId, senderId, upToId } = event;
    const iAmReader = readerId === myId;
    if (chat.user.id !== (iAmReader ? senderId : readerId)) return chat;
    const { lastMessage } = chat;
    const readEverything = iAmReader && (!lastMessage || lastMessage.id <= upToId);
    return {
      ...chat,
      unreadCount: readEverything ? 0 : chat.unreadCount,
      lastMessage:
        lastMessage && isCovered(lastMessage, event) ? { ...lastMessage, seen: true } : lastMessage,
    };
  });

/** A chat with messages stays, read-only. One without has nothing left to show. */
const markDeletedInChats = (chats: Chat[], userId: string): Chat[] =>
  chats.flatMap(chat => {
    if (chat.user.id !== userId) return [chat];
    if (!chat.lastMessage) return [];
    return [{ ...chat, user: { ...chat.user, bio: '', avatarUrl: null, isDeleted: true } }];
  });

export {
  applyMessageToChats,
  applySeenToChats,
  flattenPages,
  markDeletedInChats,
  markPagesSeen,
  peerOf,
  upsertMessage,
};
