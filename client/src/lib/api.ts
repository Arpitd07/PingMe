import type { Chat, Message, MessagePage, SessionUser, Tokens, UploadSignature } from '@/types/api';

import { ApiError, request } from './api-client';

type Session = Tokens & { user: SessionUser };

const logIn = (body: { email: string; password: string }) =>
  request<Session>('/auth/login', { method: 'POST', body });

const signUp = (body: { fullName: string; email: string; password: string; bio: string }) =>
  request<Session>('/auth/signup', { method: 'POST', body });

const logOut = () => request<object>('/auth/logout', { method: 'POST' });

const fetchMe = async () => (await request<{ user: SessionUser }>('/users/me')).user;

const updateMe = async (body: { fullName?: string; bio?: string; avatarUrl?: string }) =>
  (await request<{ user: SessionUser }>('/users/me', { method: 'PATCH', body })).user;

const deleteAccount = (body: { password: string }) =>
  request<object>('/users/me', { method: 'DELETE', body });

const fetchChats = async () => (await request<{ chats: Chat[] }>('/chats')).chats;

const fetchMessages = ({ peerId, before }: { peerId: string; before: string }) =>
  request<MessagePage>(`/chats/${peerId}/messages${before ? `?before=${before}` : ''}`);

const postMessage = async ({
  peerId,
  ...body
}: {
  peerId: string;
  clientId: string;
  text?: string;
  imageUrl?: string;
}) =>
  (await request<{ message: Message }>(`/chats/${peerId}/messages`, { method: 'POST', body }))
    .message;

const markSeen = ({ peerId, upToId }: { peerId: string; upToId: string }) =>
  request<object>(`/chats/${peerId}/seen`, { method: 'POST', body: { upToId } });

const hasSecureUrl = (value: unknown): value is { secure_url: string } =>
  typeof value === 'object' &&
  value !== null &&
  'secure_url' in value &&
  typeof value.secure_url === 'string';

/** Sends the file straight to Cloudinary using a signature from our API. */
const uploadImage = async (file: File): Promise<string> => {
  const { uploadUrl, fields } = await request<UploadSignature>('/uploads/signature', {
    method: 'POST',
  });
  const form = new FormData();
  Object.entries(fields).forEach(([name, value]) => form.append(name, value));
  form.append('file', file);
  const response = await fetch(uploadUrl, { method: 'POST', body: form });
  const uploaded: unknown = await response.json();
  if (!response.ok || !hasSecureUrl(uploaded)) throw new ApiError('Image upload failed');
  return uploaded.secure_url;
};

export {
  deleteAccount,
  fetchChats,
  fetchMe,
  fetchMessages,
  logIn,
  logOut,
  markSeen,
  postMessage,
  signUp,
  updateMe,
  uploadImage,
};
