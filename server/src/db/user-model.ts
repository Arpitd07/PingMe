import mongoose from 'mongoose';

// Field names match the first version of PingMe, so existing accounts keep working.
const userSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true },
    fullName: { type: String, required: true },
    password: { type: String, required: true },
    profilePic: { type: String, default: '' },
    bio: { type: String, default: '' },
    sessionIds: { type: [String], default: [] },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

export const UserModel = mongoose.model('User', userSchema);
