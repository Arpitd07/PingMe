import { cn } from 'cn';
import { MessagesSquare } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';

import { ChatDetails } from './chat-details';
import { ChatSidebar } from './chat-sidebar';
import { ChatThread } from './chat-thread';
import { useChats } from './use-chats';

export const ChatPage = () => {
  const { userId } = useParams();
  const { data: chats } = useChats();
  const [showDetails, setShowDetails] = useState(false);
  const peer = chats?.find(chat => chat.user.id === userId)?.user;

  if (userId && chats && !peer) return <Navigate to="/" replace />;

  return (
    <main className="mx-auto flex h-dvh max-w-[96rem] overflow-hidden border-x">
      {/* On a phone the list and the conversation take turns. */}
      <nav
        className={cn(
          'w-full shrink-0 border-r md:block md:w-80 xl:w-96',
          userId ? 'hidden' : 'block',
        )}
      >
        <ChatSidebar />
      </nav>
      <div className={cn('relative min-w-0 flex-1 md:flex', userId ? 'flex' : 'hidden')}>
        {peer ? (
          <>
            <div className="min-w-0 flex-1">
              {/* Keyed so a draft never carries over to another person. */}
              <ChatThread
                key={peer.id}
                peer={peer}
                onToggleDetails={() => setShowDetails(shown => !shown)}
              />
            </div>
            {showDetails && <ChatDetails peer={peer} onClose={() => setShowDetails(false)} />}
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 bg-muted/40 text-center">
            <span className="rounded-full bg-primary/10 p-5 text-primary">
              <MessagesSquare className="size-10" />
            </span>
            <h2 className="text-lg font-semibold">Your messages</h2>
            <p className="text-sm text-muted-foreground">Pick someone to start chatting.</p>
          </div>
        )}
      </div>
    </main>
  );
};
