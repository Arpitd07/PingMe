import { describe, expect, it } from '@jest/globals';

import { toUserId } from '../src/domain/ids.js';
import type { PasswordHasher, RealtimePublisher, UserRepository } from '../src/domain/ports.js';
import type { Account } from '../src/domain/users.js';
import { deleteAccount } from '../src/use-cases/delete-account.js';

const NOW = new Date('2026-01-02T12:00:00Z');
const account: Account = {
  id: toUserId('a'.repeat(24)),
  email: 'a@example.com',
  fullName: 'A',
  bio: '',
  avatarUrl: null,
  passwordHash: 'hash',
  sessionIds: ['session'],
  deletedAt: null,
};

const setup = () => {
  const steps: string[] = [];
  const users: Pick<UserRepository, 'markDeleted'> = {
    markDeleted: async ({ deletedAt }) => void steps.push(`closed ${deletedAt.toISOString()}`),
  };
  const passwords: Pick<PasswordHasher, 'matches'> = {
    matches: async ({ password }) => password === 'right',
  };
  const realtime: Pick<RealtimePublisher, 'accountDeleted'> = {
    accountDeleted: () => void steps.push('announced'),
  };
  const run = deleteAccount({
    users: users as UserRepository,
    passwords: passwords as PasswordHasher,
    realtime: realtime as RealtimePublisher,
    now: () => NOW,
  });
  return { run, steps };
};

describe('deleteAccount', () => {
  it('closes the account at once and announces it', async () => {
    const { run, steps } = setup();
    await expect(run({ account, password: 'right' })).resolves.toEqual({
      outcome: 'account-deleted',
    });
    expect(steps).toEqual([`closed ${NOW.toISOString()}`, 'announced']);
  });

  it('touches nothing when the password is wrong', async () => {
    const { run, steps } = setup();
    await expect(run({ account, password: 'wrong' })).resolves.toEqual({
      outcome: 'wrong-password',
    });
    expect(steps).toEqual([]);
  });
});
