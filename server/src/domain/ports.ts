import type { MessageId, UserId } from './ids.js';
import type { ConversationSummary, Message, NewMessage } from './messages.js';
import type { Account, ProfileChanges } from './users.js';

export interface UserRepository {
  findById(input: { userId: UserId }): Promise<Account | null>;
  /** Case-insensitive, so accounts stored before emails were lowercased still match. */
  findByEmail(input: { email: string }): Promise<Account | null>;
  createAccount(input: {
    email: string;
    fullName: string;
    bio: string;
    passwordHash: string;
  }): Promise<{ outcome: 'created'; account: Account } | { outcome: 'email-taken' }>;
  updateProfile(input: { userId: UserId; changes: ProfileChanges }): Promise<Account | null>;
  listContacts(input: { userId: UserId }): Promise<Account[]>;
  addSession(input: { userId: UserId; sessionId: string }): Promise<void>;
  removeSession(input: { userId: UserId; sessionId: string }): Promise<void>;
  /**
   * Keeps only the name. Login details, profile and sessions are erased at once, so tokens already
   * issued stop working and the email can be used again.
   */
  markDeleted(input: { userId: UserId; deletedAt: Date }): Promise<void>;
  findDeletedBefore(input: { time: Date }): Promise<UserId[]>;
  /** Removes a deleted account for good. Never removes one that is still in use. */
  removeAccount(input: { userId: UserId }): Promise<void>;
}

export interface MessageRepository {
  /** `already-recorded` when this sender already stored a message with the same clientId. */
  recordMessage(
    input: NewMessage,
  ): Promise<{ outcome: 'recorded' | 'already-recorded'; message: Message }>;
  /** Newest first. */
  findConversation(input: {
    userId: UserId;
    peerId: UserId;
    before?: MessageId;
    limit: number;
  }): Promise<Message[]>;
  summariseConversations(input: { userId: UserId }): Promise<ConversationSummary[]>;
  /** Marks only up to `upToId`, the newest message the reader had. Returns how many changed. */
  markConversationSeen(input: {
    senderId: UserId;
    receiverId: UserId;
    upToId: MessageId;
  }): Promise<number>;
  /** Everything the user sent and received. */
  deleteByParticipant(input: { userId: UserId }): Promise<void>;
}

export interface RealtimePublisher {
  messageCreated(message: Message): void;
  messagesSeen(input: { readerId: UserId; senderId: UserId; upToId: MessageId }): void;
  sessionEnded(input: { sessionId: string }): void;
  accountDeleted(input: { userId: UserId }): void;
  accountPurged(input: { userId: UserId }): void;
}

export interface PasswordHasher {
  hash(input: { password: string }): Promise<string>;
  matches(input: { password: string; passwordHash: string }): Promise<boolean>;
}

export interface TokenClaims {
  userId: UserId;
  sessionId: string;
}

export interface TokenService {
  issueAccess(claims: TokenClaims): string;
  issueRefresh(claims: TokenClaims): string;
  /** Null for a token that is forged, expired or of the other kind. */
  verifyAccess(input: { token: string }): TokenClaims | null;
  verifyRefresh(input: { token: string }): TokenClaims | null;
}

export interface UploadSignature {
  uploadUrl: string;
  /** Sent as form data alongside the `file` field. */
  fields: Record<string, string>;
}

export interface ImageStore {
  signUpload(input: { userId: UserId }): UploadSignature;
  /** True only for an image this user uploaded to our own storage. */
  isOwnUpload(input: { url: string; userId: UserId }): boolean;
  /** Removes every image the user uploaded. Safe to repeat. */
  deleteUploads(input: { userId: UserId }): Promise<void>;
}
