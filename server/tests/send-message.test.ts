import { describe, expect, it, jest } from '@jest/globals';

import { toMessageId, toUserId } from '../src/domain/ids.js';
import type { Message } from '../src/domain/messages.js';
import type { MessageRepository, UserRepository } from '../src/domain/ports.js';
import { sendMessage } from '../src/use-cases/send-message.js';

const SENDER = toUserId('a'.repeat(24));
const RECEIVER = toUserId('b'.repeat(24));
const input = {
  senderId: SENDER,
  receiverId: RECEIVER,
  text: 'hi',
  imageUrl: null,
  clientId: 'one',
};
const stored: Message = {
  ...input,
  id: toMessageId('c'.repeat(24)),
  seen: false,
  createdAt: new Date(0),
};

const setup = ({
  recordOutcome = 'recorded' as 'recorded' | 'already-recorded',
  receiverExists = true,
  ownImage = true,
  recipientDeleted = false,
} = {}) => {
  const messageCreated = jest.fn();
  const users: Pick<UserRepository, 'findById'> = {
    findById: async ({ userId }) =>
      receiverExists
        ? {
            id: userId,
            email: 'b@example.com',
            fullName: 'B',
            bio: '',
            avatarUrl: null,
            passwordHash: '',
            sessionIds: [],
            deletedAt: recipientDeleted ? new Date(0) : null,
          }
        : null,
  };
  const messages: Pick<MessageRepository, 'recordMessage'> = {
    recordMessage: async () => ({ outcome: recordOutcome, message: stored }),
  };
  const send = sendMessage({
    users: users as UserRepository,
    messages: messages as MessageRepository,
    images: {
      isOwnUpload: () => ownImage,
      signUpload: () => ({ uploadUrl: '', fields: {} }),
      deleteUploads: async () => {},
    },
    realtime: {
      messageCreated,
      messagesSeen: jest.fn(),
      sessionEnded: jest.fn(),
      accountDeleted: jest.fn(),
      accountPurged: jest.fn(),
    },
  });
  return { send, messageCreated };
};

describe('sendMessage', () => {
  it('refuses a deleted recipient', async () => {
    const { send, messageCreated } = setup({ recipientDeleted: true });
    await expect(send(input)).resolves.toEqual({ outcome: 'recipient-not-found' });
    expect(messageCreated).not.toHaveBeenCalled();
  });

  it('delivers a newly recorded message', async () => {
    const { send, messageCreated } = setup();
    await expect(send(input)).resolves.toEqual({ outcome: 'sent', message: stored });
    expect(messageCreated).toHaveBeenCalledWith(stored);
  });

  it('does not deliver a retried message twice', async () => {
    const { send, messageCreated } = setup({ recordOutcome: 'already-recorded' });
    await expect(send(input)).resolves.toMatchObject({ outcome: 'sent' });
    expect(messageCreated).not.toHaveBeenCalled();
  });

  it('refuses an unknown recipient and messaging yourself', async () => {
    const unknown = setup({ receiverExists: false });
    await expect(unknown.send(input)).resolves.toEqual({ outcome: 'recipient-not-found' });
    await expect(setup().send({ ...input, receiverId: SENDER })).resolves.toEqual({
      outcome: 'recipient-not-found',
    });
  });

  it("refuses an image that is not the sender's own upload", async () => {
    const { send } = setup({ ownImage: false });
    await expect(send({ ...input, imageUrl: 'https://evil.example/x.png' })).resolves.toEqual({
      outcome: 'foreign-image',
    });
  });
});
