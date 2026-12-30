import type { PasswordHasher } from '../domain/ports.js';
import { startSession } from './start-session.js';
import type { SessionDeps, StartedSession } from './start-session.js';

export type SignUpOutcome =
  ({ outcome: 'signed-up' } & StartedSession) | { outcome: 'email-taken' };

export const signUp =
  ({ passwords, ...session }: SessionDeps & { passwords: PasswordHasher }) =>
  async ({
    password,
    ...profile
  }: {
    email: string;
    fullName: string;
    bio: string;
    password: string;
  }): Promise<SignUpOutcome> => {
    // Looked up first because the unique index is case-sensitive.
    if (await session.users.findByEmail({ email: profile.email }))
      return { outcome: 'email-taken' };

    const passwordHash = await passwords.hash({ password });
    const created = await session.users.createAccount({ ...profile, passwordHash });
    if (created.outcome === 'email-taken') return created;
    return { outcome: 'signed-up', ...(await startSession(session)(created.account)) };
  };
