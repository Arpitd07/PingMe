import type { RealtimePublisher, TokenClaims, UserRepository } from '../domain/ports.js';

export const logOut =
  ({ users, realtime }: { users: UserRepository; realtime: RealtimePublisher }) =>
  async (claims: TokenClaims): Promise<{ outcome: 'logged-out' }> => {
    await users.removeSession(claims);
    realtime.sessionEnded({ sessionId: claims.sessionId });
    return { outcome: 'logged-out' };
  };
