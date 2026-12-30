import bcrypt from 'bcryptjs';

import type { PasswordHasher } from '../domain/ports.js';

const SALT_ROUNDS = 10;

export const passwordHasher: PasswordHasher = {
  hash: ({ password }) => bcrypt.hash(password, SALT_ROUNDS),
  matches: ({ password, passwordHash }) => bcrypt.compare(password, passwordHash),
};
