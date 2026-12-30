import type { MessageId, UserId } from '../domain/ids.js';
import { toMessagePage } from '../domain/messages.js';
import type { MessagePage } from '../domain/messages.js';
import type { MessageRepository } from '../domain/ports.js';

export const listMessages =
  ({ messages }: { messages: MessageRepository }) =>
  async ({
    userId,
    peerId,
    before,
    limit,
  }: {
    userId: UserId;
    peerId: UserId;
    before?: MessageId;
    limit: number;
  }): Promise<{ outcome: 'listed' } & MessagePage> => {
    // One extra row tells us whether an older page exists.
    const found = await messages.findConversation({ userId, peerId, before, limit: limit + 1 });
    return { outcome: 'listed', ...toMessagePage({ found, limit }) };
  };
