/**
 * What the server sends. Keep in step with `server/src/domain` and `server/src/realtime`; a change
 * to either side updates both in the same commit.
 */
export interface PublicProfile {
  id: string;
  fullName: string;
  bio: string;
  avatarUrl: string | null;
  /** Its chats stay readable for a while, but nothing more can be sent to it. */
  isDeleted: boolean;
}

export interface SessionUser extends PublicProfile {
  email: string;
}

export interface Message {
  id: string;
  senderId: string;
  receiverId: string;
  text: string | null;
  imageUrl: string | null;
  seen: boolean;
  createdAt: string;
  clientId: string | null;
}

export interface Chat {
  user: PublicProfile;
  lastMessage: Message | null;
  unreadCount: number;
}

export interface MessagePage {
  /** Oldest first. */
  messages: Message[];
  nextCursor: string | null;
}

export interface UploadSignature {
  uploadUrl: string;
  fields: Record<string, string>;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface SeenEvent {
  readerId: string;
  senderId: string;
  /** The newest message the reader had; later ones are still unread. */
  upToId: string;
}

export interface ServerToClientEvents {
  'message:new': (message: Message) => void;
  'message:seen': (event: SeenEvent) => void;
  'presence:update': (onlineUserIds: string[]) => void;
  typing: (event: { userId: string; isTyping: boolean }) => void;
  'user:deleted': (event: { userId: string }) => void;
  'user:purged': (event: { userId: string }) => void;
}

export interface ClientToServerEvents {
  typing: (event: { to: string; isTyping: boolean }) => void;
}
