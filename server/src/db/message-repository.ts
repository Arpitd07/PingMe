import { Types } from 'mongoose';

import { toMessageId, toUserId } from '../domain/ids.js';
import type { Message } from '../domain/messages.js';
import type { MessageRepository } from '../domain/ports.js';
import { isDuplicateKeyError } from './errors.js';
import { MessageModel } from './message-model.js';

interface MessageDocument {
  _id: Types.ObjectId;
  senderId: Types.ObjectId;
  receiverId: Types.ObjectId;
  text?: string | null;
  image?: string | null;
  seen?: boolean | null;
  clientId?: string | null;
  createdAt: Date;
}

const toMessage = (doc: MessageDocument): Message => ({
  id: toMessageId(doc._id.toString()),
  senderId: toUserId(doc.senderId.toString()),
  receiverId: toUserId(doc.receiverId.toString()),
  text: doc.text || null,
  imageUrl: doc.image || null,
  seen: doc.seen ?? false,
  clientId: doc.clientId ?? null,
  createdAt: doc.createdAt,
});

export const messageRepository: MessageRepository = {
  recordMessage: async ({ senderId, receiverId, text, imageUrl, clientId }) => {
    try {
      const doc = await MessageModel.create({
        senderId,
        receiverId,
        ...(text && { text }),
        ...(imageUrl && { image: imageUrl }),
        ...(clientId && { clientId }),
      });
      return { outcome: 'recorded', message: toMessage(doc) };
    } catch (error) {
      if (!clientId || !isDuplicateKeyError(error)) throw error;
      const existing = await MessageModel.findOne({ senderId, clientId }).orFail().lean();
      return { outcome: 'already-recorded', message: toMessage(existing) };
    }
  },

  findConversation: async ({ userId, peerId, before, limit }) => {
    const docs = await MessageModel.find({
      $or: [
        { senderId: userId, receiverId: peerId },
        { senderId: peerId, receiverId: userId },
      ],
      ...(before && { _id: { $lt: before } }),
    })
      .sort({ _id: -1 })
      .limit(limit)
      .lean();
    return docs.map(toMessage);
  },

  summariseConversations: async ({ userId }) => {
    const me = new Types.ObjectId(userId);
    const rows = await MessageModel.aggregate<{
      _id: Types.ObjectId;
      lastMessage: MessageDocument;
      unreadCount: number;
    }>([
      { $match: { $or: [{ senderId: me }, { receiverId: me }] } },
      { $sort: { _id: -1 } },
      {
        $group: {
          _id: { $cond: [{ $eq: ['$senderId', me] }, '$receiverId', '$senderId'] },
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [{ $and: [{ $eq: ['$receiverId', me] }, { $eq: ['$seen', false] }] }, 1, 0],
            },
          },
        },
      },
    ]);
    return rows.map(row => ({
      peerId: toUserId(row._id.toString()),
      lastMessage: toMessage(row.lastMessage),
      unreadCount: row.unreadCount,
    }));
  },

  markConversationSeen: async ({ senderId, receiverId, upToId }) => {
    const result = await MessageModel.updateMany(
      { senderId, receiverId, seen: false, _id: { $lte: upToId } },
      { $set: { seen: true } },
    );
    return result.modifiedCount;
  },

  deleteByParticipant: async ({ userId }) => {
    await MessageModel.deleteMany({ $or: [{ senderId: userId }, { receiverId: userId }] });
  },
};
