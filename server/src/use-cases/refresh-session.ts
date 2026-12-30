import type { TokenService, UserRepository } from '../domain/ports.js';
import { findLiveSession } from './authenticate.js';

export type RefreshSessionOutcome =
  { outcome: 'refreshed'; accessToken: string } | { outcome: 'session-ended' };

export const refreshSession =
  ({ users, tokens }: { users: UserRepository; tokens: TokenService }) =>
  async ({ refreshToken }: { refreshToken: string }): Promise<RefreshSessionOutcome> => {
    const session = await findLiveSession(users, tokens.verifyRefresh({ token: refreshToken }));
    if (!session) return { outcome: 'session-ended' };
    const accessToken = tokens.issueAccess({
      userId: session.account.id,
      sessionId: session.sessionId,
    });
    return { outcome: 'refreshed', accessToken };
  };
