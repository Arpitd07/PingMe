import type { PasswordHasher, RealtimePublisher, UserRepository } from '../domain/ports.js';
import type { Account } from '../domain/users.js';

export type DeleteAccountOutcome = { outcome: 'account-deleted' } | { outcome: 'wrong-password' };

/** Closes the account at once. Its messages and images are erased later, by the purge. */
export const deleteAccount =
  ({
    users,
    passwords,
    realtime,
    now,
  }: {
    users: UserRepository;
    passwords: PasswordHasher;
    realtime: RealtimePublisher;
    now: () => Date;
  }) =>
  async ({
    account,
    password,
  }: {
    account: Account;
    password: string;
  }): Promise<DeleteAccountOutcome> => {
    // A signed-in device is not proof enough for something that cannot be undone.
    if (!(await passwords.matches({ password, passwordHash: account.passwordHash })))
      return { outcome: 'wrong-password' };

    const userId = account.id;
    await users.markDeleted({ userId, deletedAt: now() });
    realtime.accountDeleted({ userId });
    return { outcome: 'account-deleted' };
  };
