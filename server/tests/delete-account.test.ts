import { describe, expect, it } from '@jest/globals';

import { toUserId } from '../src/domain/ids.js';
import type {
  ImageStore,
  MessageRepository,
  PasswordHasher,
  RealtimePublisher,
  UserRepository,
} from '../src/domain/ports.js';
import type { Account } from '../src/domain/users.js';
import { deleteAccount } from '../src/use-cases/delete-account.js';

const account: Account = {
  id: toUserId('a'.repeat(24)),
  email: 'a@example.com',
  fullName: 'A',
  bio: '',
  avatarUrl: null,
  passwordHash: 'hash',
  sessionIds: ['session'],
};

const setup = () => {
  const steps: string[] = [];
  let failures = 0;
  const users: Pick<UserRepository, 'deleteAccount'> = {
    deleteAccount: async () => void steps.push('account'),
  };
  const messages: Pick<MessageRepository, 'deleteByParticipant'> = {
    deleteByParticipant: async () => void steps.push('messages'),
  };
  const images: Pick<ImageStore, 'deleteUploads'> = {
    deleteUploads: async () => {
      if (failures-- > 0) throw new Error('image storage is down');
      steps.push('images');
    },
  };
  const passwords: Pick<PasswordHasher, 'matches'> = {
    matches: async ({ password }) => password === 'right',
  };
  const realtime: Pick<RealtimePublisher, 'accountDeleted'> = {
    accountDeleted: () => void steps.push('announced'),
  };
  const run = deleteAccount({
    users: users as UserRepository,
    messages: messages as MessageRepository,
    images: images as ImageStore,
    passwords: passwords as PasswordHasher,
    realtime: realtime as RealtimePublisher,
  });
  return { run, steps, failImagesOnce: () => (failures = 1) };
};

describe('deleteAccount', () => {
  it('removes images and messages before the account, then announces it', async () => {
    const { run, steps } = setup();
    await expect(run({ account, password: 'right' })).resolves.toEqual({
      outcome: 'account-deleted',
    });
    expect(steps).toEqual(['images', 'messages', 'account', 'announced']);
  });

  it('touches nothing when the password is wrong', async () => {
    const { run, steps } = setup();
    await expect(run({ account, password: 'wrong' })).resolves.toEqual({
      outcome: 'wrong-password',
    });
    expect(steps).toEqual([]);
  });

  it('keeps the account when a step fails, so trying again finishes the job', async () => {
    const { run, steps, failImagesOnce } = setup();
    failImagesOnce();
    await expect(run({ account, password: 'right' })).rejects.toThrow('image storage is down');
    expect(steps).toEqual([]);

    await run({ account, password: 'right' });
    expect(steps).toEqual(['images', 'messages', 'account', 'announced']);
  });
});
