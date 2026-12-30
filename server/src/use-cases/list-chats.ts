import type { UserId } from '../domain/ids.js';
import { byLatestMessage } from '../domain/messages.js';
import type { Chat } from '../domain/messages.js';
import type { MessageRepository, UserRepository } from '../domain/ports.js';
import { toPublicProfile } from '../domain/users.js';

export const listChats =
  ({ users, messages }: { users: UserRepository; messages: MessageRepository }) =>
  async ({ userId }: { userId: UserId }): Promise<{ outcome: 'listed'; chats: Chat[] }> => {
    const [contacts, summaries] = await Promise.all([
      users.listContacts({ userId }),
      messages.summariseConversations({ userId }),
    ]);
    const byPeer = new Map(summaries.map(summary => [summary.peerId, summary]));
    const chats = contacts
      // A deleted account is only listed where there is still a conversation to read.
      .filter(contact => !contact.deletedAt || byPeer.has(contact.id))
      .map(contact => ({
        user: toPublicProfile(contact),
        lastMessage: byPeer.get(contact.id)?.lastMessage ?? null,
        unreadCount: byPeer.get(contact.id)?.unreadCount ?? 0,
      }))
      .sort(byLatestMessage);
    return { outcome: 'listed', chats };
  };
