import { describe, expect, it } from '@jest/globals';

import { toUserId } from '../src/domain/ids.js';
import type {
  ImageStore,
  MessageRepository,
  RealtimePublisher,
  UserRepository,
} from '../src/domain/ports.js';
import { purgeDeletedAccounts } from '../src/use-cases/purge-deleted-accounts.js';

const FIRST = toUserId('a'.repeat(24));
const SECOND = toUserId('b'.repeat(24));

const setup = () => {
  const steps: string[] = [];
  const cutoffs: string[] = [];
  const failing = new Set<string>();
  const remaining = new Set([FIRST, SECOND]);
  const users: Pick<UserRepository, 'findDeletedBefore' | 'removeAccount'> = {
    findDeletedBefore: async ({ time }) => {
      cutoffs.push(time.toISOString());
      return [...remaining];
    },
    removeAccount: async ({ userId }) => {
      steps.push(`account ${userId[0]}`);
      remaining.delete(userId);
    },
  };
  const messages: Pick<MessageRepository, 'deleteByParticipant'> = {
    deleteByParticipant: async ({ userId }) => void steps.push(`messages ${userId[0]}`),
  };
  const images: Pick<ImageStore, 'deleteUploads'> = {
    deleteUploads: async ({ userId }) => {
      if (failing.has(userId)) throw new Error('image storage is down');
      steps.push(`images ${userId[0]}`);
    },
  };
  const realtime: Pick<RealtimePublisher, 'accountPurged'> = {
    accountPurged: ({ userId }) => void steps.push(`announced ${userId[0]}`),
  };
  const purge = purgeDeletedAccounts({
    users: users as UserRepository,
    messages: messages as MessageRepository,
    images: images as ImageStore,
    realtime: realtime as RealtimePublisher,
    now: () => new Date('2026-01-02T12:00:00Z'),
  });
  return { purge, steps, cutoffs, failing };
};

describe('purgeDeletedAccounts', () => {
  it('looks only for accounts deleted more than a day ago, and removes the account last', async () => {
    const { purge, steps, cutoffs } = setup();
    await expect(purge()).resolves.toMatchObject({ purgedIds: [FIRST, SECOND], failures: [] });
    expect(cutoffs).toEqual(['2026-01-01T12:00:00.000Z']);
    expect(steps.slice(0, 4)).toEqual(['images a', 'messages a', 'account a', 'announced a']);
  });

  it('carries on past a failure and finishes that account on the next run', async () => {
    const { purge, steps, failing } = setup();
    failing.add(FIRST);
    const first = await purge();
    expect(first.purgedIds).toEqual([SECOND]);
    expect(first.failures.map(({ userId }) => userId)).toEqual([FIRST]);
    expect(steps).not.toContain('account a');

    failing.delete(FIRST);
    await expect(purge()).resolves.toMatchObject({ purgedIds: [FIRST], failures: [] });
  });
});
