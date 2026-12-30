import type { Types } from 'mongoose';

import { toUserId } from '../domain/ids.js';
import type { UserRepository } from '../domain/ports.js';
import type { Account } from '../domain/users.js';
import { isDuplicateKeyError } from './errors.js';
import { UserModel } from './user-model.js';

const MAX_SESSIONS = 5;

interface UserDocument {
  _id: Types.ObjectId;
  email: string;
  fullName: string;
  password: string;
  profilePic?: string | null;
  bio?: string | null;
  sessionIds?: string[] | null;
  deletedAt?: Date | null;
}

const toAccount = (doc: UserDocument): Account => ({
  id: toUserId(doc._id.toString()),
  email: doc.email,
  fullName: doc.fullName,
  bio: doc.bio ?? '',
  avatarUrl: doc.profilePic || null,
  passwordHash: doc.password,
  sessionIds: doc.sessionIds ?? [],
  deletedAt: doc.deletedAt ?? null,
});

const toAccountOrNull = (doc: UserDocument | null) => (doc ? toAccount(doc) : null);

export const userRepository: UserRepository = {
  findById: async ({ userId }) => toAccountOrNull(await UserModel.findById(userId).lean()),

  findByEmail: async ({ email }) =>
    toAccountOrNull(
      await UserModel.findOne({ email }).collation({ locale: 'en', strength: 2 }).lean(),
    ),

  createAccount: async ({ passwordHash, ...profile }) => {
    try {
      const doc = await UserModel.create({ ...profile, password: passwordHash });
      return { outcome: 'created', account: toAccount(doc) };
    } catch (error) {
      if (isDuplicateKeyError(error)) return { outcome: 'email-taken' };
      throw error;
    }
  },

  updateProfile: async ({ userId, changes: { avatarUrl, ...changes } }) =>
    toAccountOrNull(
      await UserModel.findByIdAndUpdate(
        userId,
        { $set: { ...changes, ...(avatarUrl && { profilePic: avatarUrl }) } },
        { returnDocument: 'after' },
      ).lean(),
    ),

  listContacts: async ({ userId }) =>
    (
      await UserModel.find({ _id: { $ne: userId } })
        .sort({ fullName: 1 })
        .lean()
    ).map(toAccount),

  addSession: async ({ userId, sessionId }) => {
    await UserModel.updateOne(
      { _id: userId },
      { $push: { sessionIds: { $each: [sessionId], $slice: -MAX_SESSIONS } } },
    );
  },

  removeSession: async ({ userId, sessionId }) => {
    await UserModel.updateOne({ _id: userId }, { $pull: { sessionIds: sessionId } });
  },

  markDeleted: async ({ userId, deletedAt }) => {
    await UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          // Frees the real address, while keeping the unique index satisfied.
          email: `deleted-${userId}@deleted.invalid`,
          // Not a password hash, so no password can match it.
          password: '!',
          bio: '',
          profilePic: '',
          sessionIds: [],
          deletedAt,
        },
      },
    );
  },

  findDeletedBefore: async ({ time }) =>
    (await UserModel.find({ deletedAt: { $lte: time } }, { _id: 1 }).lean()).map(doc =>
      toUserId(doc._id.toString()),
    ),

  removeAccount: async ({ userId }) => {
    await UserModel.deleteOne({ _id: userId, deletedAt: { $ne: null } });
  },
};
