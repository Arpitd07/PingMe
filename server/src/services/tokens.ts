import jwt from 'jsonwebtoken';
import type { SignOptions } from 'jsonwebtoken';

import { parseUserId } from '../domain/ids.js';
import type { TokenClaims, TokenService } from '../domain/ports.js';

const ACCESS_TOKEN_LIFETIME = '15m';
const REFRESH_TOKEN_LIFETIME = '30d';

const sign = (
  { userId, sessionId }: TokenClaims,
  secret: string,
  expiresIn: SignOptions['expiresIn'],
) => jwt.sign({ sid: sessionId }, secret, { subject: userId, expiresIn, algorithm: 'HS256' });

const verify = (token: string, secret: string): TokenClaims | null => {
  try {
    const payload = jwt.verify(token, secret, { algorithms: ['HS256'] });
    if (typeof payload === 'string') return null;
    const userId = parseUserId(payload.sub);
    const sessionId: unknown = payload.sid;
    return userId && typeof sessionId === 'string' ? { userId, sessionId } : null;
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
};

export const createTokenService = ({
  accessSecret,
  refreshSecret,
}: {
  accessSecret: string;
  refreshSecret: string;
}): TokenService => ({
  issueAccess: claims => sign(claims, accessSecret, ACCESS_TOKEN_LIFETIME),
  issueRefresh: claims => sign(claims, refreshSecret, REFRESH_TOKEN_LIFETIME),
  verifyAccess: ({ token }) => verify(token, accessSecret),
  verifyRefresh: ({ token }) => verify(token, refreshSecret),
});
