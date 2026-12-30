import type { UserId } from './ids.js';

export interface PublicProfile {
  id: UserId;
  fullName: string;
  bio: string;
  avatarUrl: string | null;
  /** Its chats stay readable for a while, but nothing more can be sent to it. */
  isDeleted: boolean;
}

export interface SessionUser extends PublicProfile {
  email: string;
}

// `isDeleted` is worked out from `deletedAt`, so an account does not store it.
export interface Account extends Omit<SessionUser, 'isDeleted'> {
  passwordHash: string;
  sessionIds: string[];
  deletedAt: Date | null;
}

/** How long others can still read a deleted account's chats before they are erased. */
export const DELETED_ACCOUNT_RETENTION_MS = 24 * 60 * 60 * 1000;

export interface ProfileChanges {
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
}

export const toPublicProfile = ({
  id,
  fullName,
  bio,
  avatarUrl,
  deletedAt,
}: Account): PublicProfile => ({
  id,
  fullName,
  bio,
  avatarUrl,
  isDeleted: deletedAt !== null,
});

export const toSessionUser = (account: Account): SessionUser => ({
  ...toPublicProfile(account),
  email: account.email,
});
