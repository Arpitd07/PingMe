import type { UserId } from '../domain/ids.js';
import type {
  ImageStore,
  MessageRepository,
  RealtimePublisher,
  UserRepository,
} from '../domain/ports.js';
import { DELETED_ACCOUNT_RETENTION_MS } from '../domain/users.js';

export interface PurgeOutcome {
  outcome: 'purged';
  purgedIds: UserId[];
  failures: { userId: UserId; error: unknown }[];
}

/** Erases accounts deleted longer ago than the retention period. Safe to run at any time. */
export const purgeDeletedAccounts =
  ({
    users,
    messages,
    images,
    realtime,
    now,
  }: {
    users: UserRepository;
    messages: MessageRepository;
    images: ImageStore;
    realtime: RealtimePublisher;
    now: () => Date;
  }) =>
  async (): Promise<PurgeOutcome> => {
    const time = new Date(now().getTime() - DELETED_ACCOUNT_RETENTION_MS);
    const purgedIds: UserId[] = [];
    const failures: PurgeOutcome['failures'] = [];

    for (const userId of await users.findDeletedBefore({ time })) {
      try {
        // The account goes last: while it exists, the next run finds it and finishes the job.
        await images.deleteUploads({ userId });
        await messages.deleteByParticipant({ userId });
        await users.removeAccount({ userId });
        realtime.accountPurged({ userId });
        purgedIds.push(userId);
      } catch (error) {
        // One account that cannot be erased yet must not hold back the others.
        failures.push({ userId, error });
      }
    }
    return { outcome: 'purged', purgedIds, failures };
  };
