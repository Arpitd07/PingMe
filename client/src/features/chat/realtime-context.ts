import { createContext, useContext } from 'react';

export interface Realtime {
  onlineIds: ReadonlySet<string>;
  typingIds: ReadonlySet<string>;
  isReconnecting: boolean;
  sendTyping: (to: string, isTyping: boolean) => void;
}

export const RealtimeContext = createContext<Realtime | null>(null);

export const useRealtime = () => {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error('useRealtime needs RealtimeProvider');
  return context;
};
