import type { MessageId, UserId } from '../domain/ids.js';
import type { MessageRepository, RealtimePublisher } from '../domain/ports.js';

export const markSeen =
  ({ messages, realtime }: { messages: MessageRepository; realtime: RealtimePublisher }) =>
  async ({
    readerId,
    senderId,
    upToId,
  }: {
    readerId: UserId;
    senderId: UserId;
    upToId: MessageId;
  }): Promise<{ outcome: 'marked'; changed: number }> => {
    const changed = await messages.markConversationSeen({
      senderId,
      receiverId: readerId,
      upToId,
    });
    if (changed > 0) realtime.messagesSeen({ readerId, senderId, upToId });
    return { outcome: 'marked', changed };
  };
