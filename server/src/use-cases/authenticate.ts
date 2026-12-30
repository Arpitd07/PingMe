import type { TokenClaims, TokenService, UserRepository } from '../domain/ports.js';
import type { Account } from '../domain/users.js';

export interface SignedInSession {
  account: Account;
  sessionId: string;
}

/** Logging out removes the session id, which revokes tokens that have not expired yet. */
export const findLiveSession = async (
  users: UserRepository,
  claims: TokenClaims | null,
): Promise<SignedInSession | null> => {
  if (!claims) return null;
  const account = await users.findById({ userId: claims.userId });
  return account?.sessionIds.includes(claims.sessionId)
    ? { account, sessionId: claims.sessionId }
    : null;
};

export const authenticate =
  ({ users, tokens }: { users: UserRepository; tokens: TokenService }) =>
  ({ accessToken }: { accessToken: string }) =>
    findLiveSession(users, tokens.verifyAccess({ token: accessToken }));
