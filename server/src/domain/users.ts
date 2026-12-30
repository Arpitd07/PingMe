import type { UserId } from './ids.js';

export interface PublicProfile {
  id: UserId;
  fullName: string;
  bio: string;
  avatarUrl: string | null;
}

export interface SessionUser extends PublicProfile {
  email: string;
}

export interface Account extends SessionUser {
  passwordHash: string;
  sessionIds: string[];
}

export interface ProfileChanges {
  fullName?: string;
  bio?: string;
  avatarUrl?: string;
}

export const toPublicProfile = ({ id, fullName, bio, avatarUrl }: Account): PublicProfile => ({
  id,
  fullName,
  bio,
  avatarUrl,
});

export const toSessionUser = (account: Account): SessionUser => ({
  ...toPublicProfile(account),
  email: account.email,
});
