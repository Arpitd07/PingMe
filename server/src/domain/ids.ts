type Brand<T, Name extends string> = T & { readonly __brand: Name };

export type UserId = Brand<string, 'user-id'>;
export type MessageId = Brand<string, 'message-id'>;

const OBJECT_ID_PATTERN = /^[a-f\d]{24}$/i;

export const isUserId = (value: unknown): value is UserId =>
  typeof value === 'string' && OBJECT_ID_PATTERN.test(value);

export const isMessageId = (value: unknown): value is MessageId =>
  typeof value === 'string' && OBJECT_ID_PATTERN.test(value);

export const parseUserId = (value: unknown): UserId | null => (isUserId(value) ? value : null);

/** For values that are ids by construction, such as a stored document's own id. */
export const toUserId = (value: string): UserId => {
  if (!isUserId(value)) throw new Error(`Not a user id: ${value}`);
  return value;
};

export const toMessageId = (value: string): MessageId => {
  if (!isMessageId(value)) throw new Error(`Not a message id: ${value}`);
  return value;
};
