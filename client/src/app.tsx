import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import { LoaderCircle } from 'lucide-react';
import { useState, useSyncExternalStore } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { Toaster } from '@/components/ui/sonner';
import { AuthPage } from '@/features/auth/auth-page';
import { CurrentUserContext } from '@/features/auth/current-user';
import { useLogOut } from '@/features/auth/use-log-out';
import { ChatPage } from '@/features/chat/chat-page';
import { RealtimeProvider } from '@/features/chat/realtime-provider';
import { fetchMe } from '@/lib/api';
import { sessionKey, subscribeToSession } from '@/lib/session';

const SignedIn = () => {
  const logOut = useLogOut();
  const { data: user, isError, refetch } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

  if (!user)
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-2">
        {isError ? (
          <>
            <p className="text-muted-foreground">Could not reach PingMe.</p>
            <Button onClick={() => void refetch()}>Try again</Button>
            <Button variant="link" onClick={() => void logOut()}>
              Log out
            </Button>
          </>
        ) : (
          <LoaderCircle aria-label="Loading" className="animate-spin text-muted-foreground" />
        )}
      </div>
    );

  return (
    <CurrentUserContext value={user}>
      <RealtimeProvider>
        <Routes>
          <Route path="/" element={<ChatPage />} />
          <Route path="/chat/:userId" element={<ChatPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RealtimeProvider>
    </CurrentUserContext>
  );
};

/** Each login gets its own cache, so nothing from the previous account can show. */
const Session = () => {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      <SignedIn />
    </QueryClientProvider>
  );
};

export const App = () => {
  const key = useSyncExternalStore(subscribeToSession, sessionKey);
  return (
    <MotionConfig reducedMotion="user">
      {key ? <Session key={key} /> : <AuthPage />}
      <Toaster />
    </MotionConfig>
  );
};
