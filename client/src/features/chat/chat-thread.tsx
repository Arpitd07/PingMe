import { ChevronLeft, Info, LoaderCircle } from 'lucide-react';
import { useEffect, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';

import { Button } from '@/components/ui/button';
import { UserAvatar } from '@/components/user-avatar';
import { useCurrentUser } from '@/features/auth/current-user';
import { markSeen } from '@/lib/api';
import type { PublicProfile } from '@/types/api';

import type { ThreadItem } from './message-bubble';
import { MessageComposer } from './message-composer';
import type { Draft } from './message-composer';
import { MessageList } from './message-list';
import { useRealtime } from './realtime-context';
import { useMessages, usePendingMessages, useSendMessage } from './use-chats';

const subscribeToVisibility = (listener: () => void) => {
  document.addEventListener('visibilitychange', listener);
  return () => document.removeEventListener('visibilitychange', listener);
};

export const ChatThread = ({
  peer,
  onToggleDetails,
}: {
  peer: PublicProfile;
  onToggleDetails: () => void;
}) => {
  const me = useCurrentUser();
  const { onlineIds, typingIds, isReconnecting, sendTyping } = useRealtime();
  const messages = useMessages(peer.id);
  const { mutate: send } = useSendMessage(peer.id);
  const delivered = messages.data ?? [];
  const pending = usePendingMessages(
    peer.id,
    new Set(delivered.flatMap(({ clientId }) => clientId ?? [])),
  );
  const isVisible = useSyncExternalStore(
    subscribeToVisibility,
    () => document.visibilityState === 'visible',
  );
  // Changes with each new unread message, so every one of them gets acknowledged.
  const lastUnseenId = delivered.findLast(
    message => message.senderId === peer.id && !message.seen,
  )?.id;

  useEffect(() => {
    if (!lastUnseenId || !isVisible) return;
    markSeen({ peerId: peer.id, upToId: lastUnseenId }).catch((error: unknown) =>
      console.error('Could not mark messages as seen:', error),
    );
  }, [lastUnseenId, isVisible, peer.id]);

  const items: ThreadItem[] = [
    ...delivered.map(message => ({
      key: message.clientId ?? message.id,
      isMine: message.senderId === me.id,
      text: message.text,
      imageUrl: message.imageUrl,
      createdAt: message.createdAt,
      state: message.seen ? ('seen' as const) : ('sent' as const),
    })),
    ...pending.map(({ outgoing, hasFailed }) => ({
      key: outgoing.clientId,
      isMine: true,
      text: outgoing.text ?? null,
      imageUrl: outgoing.previewUrl ?? null,
      createdAt: outgoing.createdAt,
      state: hasFailed ? ('failed' as const) : ('sending' as const),
      retry: () => send(outgoing),
    })),
  ];

  const sendDraft = (draft: Draft) =>
    send({
      ...draft,
      peerId: peer.id,
      clientId: crypto.randomUUID(),
      createdAt: new Date().toISOString(),
    });

  const isOnline = onlineIds.has(peer.id);
  const isTyping = typingIds.has(peer.id);
  const status = isTyping ? 'typing…' : isOnline ? 'Online' : 'Offline';

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col">
      <header className="flex items-center gap-3 border-b px-3 py-2.5">
        <Button variant="ghost" size="icon-lg" className="md:hidden" asChild>
          <Link to="/" aria-label="Back to chats">
            <ChevronLeft />
          </Link>
        </Button>
        <UserAvatar user={peer} isOnline={isOnline} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate leading-tight font-semibold">{peer.fullName}</h2>
          <p className={isTyping ? 'text-xs text-primary' : 'text-xs text-muted-foreground'}>
            {status}
          </p>
        </div>
        <Button variant="ghost" size="icon-lg" onClick={onToggleDetails} aria-label="Details">
          <Info />
        </Button>
      </header>

      {isReconnecting && (
        <p role="status" className="bg-amber-500/15 py-1 text-center text-xs">
          Reconnecting…
        </p>
      )}

      {messages.isPending ? (
        <div className="flex flex-1 items-center justify-center bg-muted/40">
          <LoaderCircle className="animate-spin text-muted-foreground" />
        </div>
      ) : messages.isError ? (
        <div className="flex flex-1 flex-col items-center justify-center bg-muted/40 text-sm">
          <p className="text-muted-foreground">Could not load this conversation.</p>
          <Button variant="link" onClick={() => void messages.refetch()}>
            Try again
          </Button>
        </div>
      ) : (
        <MessageList
          items={items}
          isTyping={isTyping}
          hasOlder={messages.hasNextPage}
          isLoadingOlder={messages.isFetchingNextPage}
          onLoadOlder={() => void messages.fetchNextPage()}
        />
      )}

      <MessageComposer onSend={sendDraft} onTyping={isNow => sendTyping(peer.id, isNow)} />
    </section>
  );
};
