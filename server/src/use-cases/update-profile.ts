import type { UserId } from '../domain/ids.js';
import type { ImageStore, UserRepository } from '../domain/ports.js';
import { toSessionUser } from '../domain/users.js';
import type { ProfileChanges, SessionUser } from '../domain/users.js';

export type UpdateProfileOutcome =
  | { outcome: 'updated'; user: SessionUser }
  | { outcome: 'foreign-image' }
  | { outcome: 'user-not-found' };

export const updateProfile =
  ({ users, images }: { users: UserRepository; images: ImageStore }) =>
  async ({
    userId,
    changes,
  }: {
    userId: UserId;
    changes: ProfileChanges;
  }): Promise<UpdateProfileOutcome> => {
    if (changes.avatarUrl && !images.isOwnUpload({ url: changes.avatarUrl, userId }))
      return { outcome: 'foreign-image' };
    const account = await users.updateProfile({ userId, changes });
    return account
      ? { outcome: 'updated', user: toSessionUser(account) }
      : { outcome: 'user-not-found' };
  };
