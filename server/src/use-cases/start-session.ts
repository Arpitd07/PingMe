import type { TokenService, UserRepository } from '../domain/ports.js';
import { toSessionUser } from '../domain/users.js';
import type { Account, SessionUser } from '../domain/users.js';

export interface StartedSession {
  user: SessionUser;
  accessToken: string;
  refreshToken: string;
}

export interface SessionDeps {
  users: UserRepository;
  tokens: TokenService;
  createSessionId: () => string;
}

export const startSession =
  ({ users, tokens, createSessionId }: SessionDeps) =>
  async (account: Account): Promise<StartedSession> => {
    const claims = { userId: account.id, sessionId: createSessionId() };
    await users.addSession(claims);
    return {
      user: toSessionUser(account),
      accessToken: tokens.issueAccess(claims),
      refreshToken: tokens.issueRefresh(claims),
    };
  };
