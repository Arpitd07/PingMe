import { clearTokens, readTokens, writeTokens } from './session';

export const API_URL = import.meta.env.VITE_BACKEND_URL ?? 'http://localhost:5000';

interface Envelope {
  Status: boolean;
  Message: string;
  Response: { outcome?: string };
}

export class ApiError extends Error {
  readonly outcome: string | undefined;

  constructor(message: string, outcome?: string) {
    super(message);
    this.name = 'ApiError';
    this.outcome = outcome;
  }
}

const isEnvelope = <T>(value: unknown): value is Envelope & { Response: T } =>
  typeof value === 'object' &&
  value !== null &&
  'Status' in value &&
  'Message' in value &&
  'Response' in value;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: object;
}

const send = (path: string, { method = 'GET', body }: RequestOptions) => {
  const accessToken = readTokens()?.accessToken;
  return fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
    },
    ...(body && { body: JSON.stringify(body) }),
  });
};

let refreshing: Promise<boolean> | null = null;

const renew = async (): Promise<boolean> => {
  const tokens = readTokens();
  if (!tokens) return false;
  const response = await send('/auth/refresh', {
    method: 'POST',
    body: { refreshToken: tokens.refreshToken },
  });
  if (response.status === 401) {
    clearTokens();
    return false;
  }
  const envelope: unknown = await response.json();
  if (!isEnvelope<{ accessToken: string }>(envelope) || !envelope.Status) return false;
  writeTokens({ ...tokens, accessToken: envelope.Response.accessToken });
  return true;
};

/** Shared by every caller that finds its token expired, so only one renewal runs at a time. */
export const refreshAccessToken = () => {
  refreshing ??= renew().finally(() => {
    refreshing = null;
  });
  return refreshing;
};

export const request = async <T>(path: string, options: RequestOptions = {}): Promise<T> => {
  let response = await send(path, options);
  if (response.status === 401 && (await refreshAccessToken())) response = await send(path, options);

  const envelope: unknown = await response.json();
  if (!isEnvelope<T>(envelope)) throw new ApiError('Unexpected reply from the server');
  if (!envelope.Status) throw new ApiError(envelope.Message, envelope.Response.outcome);
  return envelope.Response;
};
