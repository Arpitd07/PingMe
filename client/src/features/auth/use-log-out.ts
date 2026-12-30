import { logOut } from '@/lib/api';
import { clearTokens } from '@/lib/session';

export const useLogOut = () => async () => {
  try {
    await logOut();
  } catch (error) {
    // Still sign out locally; the server session expires on its own.
    console.error('Could not end the session on the server:', error);
  } finally {
    clearTokens();
  }
};
