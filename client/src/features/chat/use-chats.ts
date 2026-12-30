import {
  useInfiniteQuery,
  useMutation,
  useMutationState,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { useCurrentUser } from '@/features/auth/current-user';
import { fetchChats, fetchMessages, postMessage, uploadImage } from '@/lib/api';
import { flattenPages } from '@/lib/message-cache';

import { applyMessage, CHATS_KEY, messagesKey } from './chat-cache';

export interface Outgoing {
  peerId: string;
  clientId: string;
  text?: string;
  file?: File;
  previewUrl?: string;
  createdAt: string;
}

export interface PendingMessage {
  outgoing: Outgoing;
  hasFailed: boolean;
}

const sendKey = (peerId: string) => ['send', peerId];

const isOutgoing = (value: unknown): value is Outgoing =>
  typeof value === 'object' && value !== null && 'clientId' in value && 'peerId' in value;

const useChats = () => useQuery({ queryKey: CHATS_KEY, queryFn: fetchChats });

const useMessages = (peerId: string) =>
  useInfiniteQuery({
    queryKey: messagesKey(peerId),
    queryFn: ({ pageParam }) => fetchMessages({ peerId, before: pageParam }),
    // Empty means the newest page.
    initialPageParam: '',
    getNextPageParam: page => page.nextCursor,
    select: flattenPages,
  });

const useSendMessage = (peerId: string) => {
  const queryClient = useQueryClient();
  const { id: myId } = useCurrentUser();
  return useMutation({
    mutationKey: sendKey(peerId),
    // One at a time per conversation, so messages arrive in the order they were typed.
    scope: { id: `send-${peerId}` },
    // Failed messages stay on screen until retried.
    gcTime: Infinity,
    mutationFn: async ({ clientId, text, file }: Outgoing) =>
      postMessage({ peerId, clientId, text, imageUrl: file && (await uploadImage(file)) }),
    onSuccess: (message, { previewUrl }) => {
      applyMessage(queryClient, message, myId);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    },
  });
};

/** Messages still sending or failed. A retry reuses the clientId, so the latest attempt wins. */
const usePendingMessages = (peerId: string, deliveredIds: ReadonlySet<string>) => {
  const attempts = useMutationState({
    filters: { mutationKey: sendKey(peerId) },
    select: ({ state }) => ({ outgoing: state.variables, status: state.status }),
  });
  const latest = new Map<string, PendingMessage & { status: string }>();
  attempts.forEach(({ outgoing, status }) => {
    if (isOutgoing(outgoing))
      latest.set(outgoing.clientId, { outgoing, status, hasFailed: status === 'error' });
  });
  return [...latest.values()].filter(
    ({ outgoing, status }) => status !== 'success' && !deliveredIds.has(outgoing.clientId),
  );
};

export { useChats, useMessages, usePendingMessages, useSendMessage };
