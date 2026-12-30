import type { Message, NewMessage } from '../domain/messages.js';
import type {
  ImageStore,
  MessageRepository,
  RealtimePublisher,
  UserRepository,
} from '../domain/ports.js';

export type SendMessageOutcome =
  | { outcome: 'sent'; message: Message }
  | { outcome: 'recipient-not-found' }
  | { outcome: 'foreign-image' };

export const sendMessage =
  ({
    users,
    messages,
    images,
    realtime,
  }: {
    users: UserRepository;
    messages: MessageRepository;
    images: ImageStore;
    realtime: RealtimePublisher;
  }) =>
  async (input: NewMessage): Promise<SendMessageOutcome> => {
    const { senderId, receiverId, imageUrl } = input;
    const recipient = await users.findById({ userId: receiverId });
    if (senderId === receiverId || !recipient || recipient.deletedAt)
      return { outcome: 'recipient-not-found' };
    if (imageUrl && !images.isOwnUpload({ url: imageUrl, userId: senderId }))
      return { outcome: 'foreign-image' };

    const { outcome, message } = await messages.recordMessage(input);
    // A retry of a stored message must not be delivered twice.
    if (outcome === 'recorded') realtime.messageCreated(message);
    return { outcome: 'sent', message };
  };
