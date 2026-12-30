import type {
  ImageStore,
  MessageRepository,
  PasswordHasher,
  RealtimePublisher,
  UserRepository,
} from '../domain/ports.js';
import type { Account } from '../domain/users.js';

export type DeleteAccountOutcome = { outcome: 'account-deleted' } | { outcome: 'wrong-password' };

export const deleteAccount =
  ({
    users,
    messages,
    images,
    passwords,
    realtime,
  }: {
    users: UserRepository;
    messages: MessageRepository;
    images: ImageStore;
    passwords: PasswordHasher;
    realtime: RealtimePublisher;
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
    // The account goes last. If an earlier step fails, the user can still sign in and try again.
    await images.deleteUploads({ userId });
    await messages.deleteByParticipant({ userId });
    await users.deleteAccount({ userId });
    realtime.accountDeleted({ userId });
    return { outcome: 'account-deleted' };
  };
