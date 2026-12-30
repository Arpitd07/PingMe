import type { MessageId, UserId } from './ids.js';
import type { PublicProfile } from './users.js';

export interface Message {
  id: MessageId;
  senderId: UserId;
  receiverId: UserId;
  text: string | null;
  imageUrl: string | null;
  seen: boolean;
  createdAt: Date;
  /** Set by the sender, so a retried send is stored once and an optimistic bubble can be matched. */
  clientId: string | null;
}

export interface NewMessage {
  senderId: UserId;
  receiverId: UserId;
  text: string | null;
  imageUrl: string | null;
  clientId: string | null;
}

export interface ConversationSummary {
  peerId: UserId;
  lastMessage: Message;
  unreadCount: number;
}

export interface Chat {
  user: PublicProfile;
  lastMessage: Message | null;
  unreadCount: number;
}

export interface MessagePage {
  /** Oldest first. */
  messages: Message[];
  /** Pass as `before` to load older messages; null when there are none. */
  nextCursor: MessageId | null;
}

/** `found` is newest first and holds one row beyond `limit` when an older page exists. */
export const toMessagePage = ({
  found,
  limit,
}: {
  found: Message[];
  limit: number;
}): MessagePage => {
  const page = found.slice(0, limit);
  const nextCursor = found.length > limit ? (page.at(-1)?.id ?? null) : null;
  return { messages: page.reverse(), nextCursor };
};

/** Most recent conversations first; people never messaged keep the order they came in. */
export const byLatestMessage = (a: Chat, b: Chat): number =>
  (b.lastMessage?.createdAt.getTime() ?? 0) - (a.lastMessage?.createdAt.getTime() ?? 0);
