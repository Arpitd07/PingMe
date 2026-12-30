import type { PasswordHasher } from '../domain/ports.js';
import { startSession } from './start-session.js';
import type { SessionDeps, StartedSession } from './start-session.js';

export type LogInOutcome =
  ({ outcome: 'logged-in' } & StartedSession) | { outcome: 'bad-credentials' };

export const logIn =
  ({ passwords, ...session }: SessionDeps & { passwords: PasswordHasher }) =>
  async ({ email, password }: { email: string; password: string }): Promise<LogInOutcome> => {
    const account = await session.users.findByEmail({ email });
    // One outcome for both failures, so the reply does not reveal which emails have accounts.
    if (!account) return { outcome: 'bad-credentials' };
    if (!(await passwords.matches({ password, passwordHash: account.passwordHash })))
      return { outcome: 'bad-credentials' };
    return { outcome: 'logged-in', ...(await startSession(session)(account)) };
  };
