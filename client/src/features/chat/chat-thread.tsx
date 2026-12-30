import { cn } from 'cn';
import { ChevronLeft, Info } from 'lucide-react';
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
    // Nothing more can reach a deleted account, so there is nothing to retry.
    ...(peer.isDeleted ? [] : pending).map(({ outgoing, hasFailed }) => ({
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
  const presence = isTyping ? 'typing…' : isOnline ? 'Online' : 'Offline';
  const status = peer.isDeleted ? 'Account deleted' : presence;

  return (
    <section className="flex h-full min-h-0 min-w-0 flex-col">
      <header className="flex h-16 shrink-0 items-center gap-3 border-b px-3">
        <Button variant="ghost" size="icon-lg" className="md:hidden" asChild>
          <Link to="/" aria-label="Back to chats">
            <ChevronLeft />
          </Link>
        </Button>
        <div className="relative flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-muted">
          <UserAvatar user={peer} isOnline={isOnline} />
          <div className="min-w-0 flex-1">
            <h2 className="truncate leading-tight font-semibold">{peer.fullName}</h2>
            <p className={cn('text-xs', isTyping ? 'text-primary' : 'text-muted-foreground')}>
              {status}
            </p>
          </div>
          {/* Laid over the row, so all of it can be tapped and the name is still a heading. */}
          <button
            type="button"
            onClick={onToggleDetails}
            aria-label={`View ${peer.fullName}'s profile`}
            className="absolute inset-0 rounded-lg"
          />
        </div>
        <Button variant="ghost" size="icon-lg" onClick={onToggleDetails} aria-label="Details">
          <Info />
        </Button>
      </header>

      {isReconnecting && (
        <p role="status" className="bg-warning py-1 text-center text-xs text-warning-foreground">
          Reconnecting…
        </p>
      )}

      {messages.isPending ? (
        <div
          role="status"
          aria-label="Loading messages"
          className="mx-auto flex w-full max-w-3xl flex-1 animate-pulse flex-col justify-end gap-3 p-4"
        >
          <span className="h-9 w-2/5 rounded-2xl bg-muted" />
          <span className="h-9 w-1/2 self-end rounded-2xl bg-muted" />
          <span className="h-9 w-1/3 rounded-2xl bg-muted" />
        </div>
      ) : messages.isError ? (
        <div className="flex flex-1 flex-col items-center justify-center text-sm">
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

      {peer.isDeleted ? (
        <p
          role="status"
          className="mx-auto w-full max-w-3xl px-4 pt-3 pb-[max(1.5rem,env(safe-area-inset-bottom))] text-center text-sm text-muted-foreground"
        >
          {peer.fullName} deleted their account. This chat will be removed within a day.
        </p>
      ) : (
        <MessageComposer onSend={sendDraft} onTyping={isNow => sendTyping(peer.id, isNow)} />
      )}
    </section>
  );
};
