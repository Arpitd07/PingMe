/** HTTP edge of conversations. The other person is always named by `:userId` in the path. */
import type { Request, Response } from 'express';
import { z } from 'zod';

import { useCases } from '../composition-root.js';
import { isMessageId, parseUserId } from '../domain/ids.js';
import type { MessageId } from '../domain/ids.js';
import type { SendMessageOutcome } from '../use-cases/send-message.js';
import { handleErrorResponse, handleSuccessResponse } from '../utils/response-handler.js';
import { sessionOf } from '../utils/signed-in-session.js';
import { validate } from '../utils/validate.js';

const DEFAULT_PAGE_SIZE = 30;
const MAX_PAGE_SIZE = 100;
const MAX_TEXT_LENGTH = 4000;

const pageSchema = z.object({
  before: z.custom<MessageId>(isMessageId, 'Invalid cursor').optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
const messageSchema = z
  .object({
    text: z.string().trim().max(MAX_TEXT_LENGTH).optional(),
    imageUrl: z.url().optional(),
    clientId: z.uuid().optional(),
  })
  .refine(body => body.text || body.imageUrl, 'A message needs text or an image');

const seenSchema = z.object({ upToId: z.custom<MessageId>(isMessageId, 'Invalid message id') });

const SEND_MESSAGE_MESSAGE = {
  sent: 'Message sent',
  'recipient-not-found': 'User not found',
  'foreign-image': 'Upload the image first',
} as const satisfies Record<SendMessageOutcome['outcome'], string>;

const replyUnknownPeer = (res: Response) =>
  handleErrorResponse(res, 'User not found', { outcome: 'recipient-not-found' });

/** GET /chats */
const listChats = async (req: Request, res: Response) => {
  try {
    const result = await useCases.listChats({ userId: sessionOf(req).account.id });
    handleSuccessResponse(res, true, 'Chats fetched', result);
  } catch (error) {
    console.error('Error in listChats:', error);
    handleErrorResponse(res, 'Failed to fetch chats', {}, 500);
  }
};

/** GET /chats/:userId/messages */
const listMessages = async (req: Request, res: Response) => {
  try {
    const peerId = parseUserId(req.params.userId);
    if (!peerId) return replyUnknownPeer(res);
    const query = validate(pageSchema, req.query);
    if (!query.isValid) return handleErrorResponse(res, query.message, query.responseData);
    const userId = sessionOf(req).account.id;
    const result = await useCases.listMessages({ userId, peerId, ...query.value });
    handleSuccessResponse(res, true, 'Messages fetched', result);
  } catch (error) {
    console.error('Error in listMessages:', error);
    handleErrorResponse(res, 'Failed to fetch messages', {}, 500);
  }
};

/** POST /chats/:userId/messages */
const sendMessage = async (req: Request, res: Response) => {
  try {
    const receiverId = parseUserId(req.params.userId);
    if (!receiverId) return replyUnknownPeer(res);
    const body = validate(messageSchema, req.body);
    if (!body.isValid) return handleErrorResponse(res, body.message, body.responseData);
    const result = await useCases.sendMessage({
      senderId: sessionOf(req).account.id,
      receiverId,
      text: body.value.text || null,
      imageUrl: body.value.imageUrl ?? null,
      clientId: body.value.clientId ?? null,
    });
    const sent = result.outcome === 'sent';
    handleSuccessResponse(res, sent, SEND_MESSAGE_MESSAGE[result.outcome], result);
  } catch (error) {
    console.error('Error in sendMessage:', error);
    handleErrorResponse(res, 'Failed to send the message', {}, 500);
  }
};

/** POST /chats/:userId/seen */
const markSeen = async (req: Request, res: Response) => {
  try {
    const senderId = parseUserId(req.params.userId);
    if (!senderId) return replyUnknownPeer(res);
    const body = validate(seenSchema, req.body);
    if (!body.isValid) return handleErrorResponse(res, body.message, body.responseData);
    const readerId = sessionOf(req).account.id;
    const result = await useCases.markSeen({ readerId, senderId, ...body.value });
    handleSuccessResponse(res, true, 'Marked as seen', result);
  } catch (error) {
    console.error('Error in markSeen:', error);
    handleErrorResponse(res, 'Failed to mark as seen', {}, 500);
  }
};

export { listChats, listMessages, markSeen, sendMessage };
