import type { Tokens } from '@/types/api';

const STORAGE_KEY = 'pingme.session';
const listeners = new Set<() => void>();

const isTokens = (value: unknown): value is Tokens =>
  typeof value === 'object' &&
  value !== null &&
  'accessToken' in value &&
  typeof value.accessToken === 'string' &&
  'refreshToken' in value &&
  typeof value.refreshToken === 'string';

// localStorage is readable by any script on the page. It is used because the web app and API are
// on different origins, where browsers increasingly block cross-site cookies.
const readTokens = (): Tokens | null => {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return null;
  try {
    const parsed: unknown = JSON.parse(stored);
    return isTokens(parsed) ? parsed : null;
  } catch (error) {
    console.error('Discarding an unreadable session:', error);
    return null;
  }
};

const notify = () => listeners.forEach(listener => listener());

const writeTokens = ({ accessToken, refreshToken }: Tokens) => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify({ accessToken, refreshToken }));
  notify();
};

const clearTokens = () => {
  localStorage.removeItem(STORAGE_KEY);
  notify();
};

/** Also fires when another tab logs in or out. */
const subscribeToSession = (listener: () => void) => {
  listeners.add(listener);
  window.addEventListener('storage', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', listener);
  };
};

/** Stays the same across access token renewals and changes on every new login. */
const sessionKey = () => readTokens()?.refreshToken ?? null;

export { clearTokens, readTokens, sessionKey, subscribeToSession, writeTokens };
