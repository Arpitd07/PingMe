import { createContext, useContext } from 'react';

import type { SessionUser } from '@/types/api';

export const CurrentUserContext = createContext<SessionUser | null>(null);

/** Only for components rendered inside a signed-in session. */
export const useCurrentUser = () => {
  const user = useContext(CurrentUserContext);
  if (!user) throw new Error('useCurrentUser needs a signed-in session');
  return user;
};
