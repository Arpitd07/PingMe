import mongoose from 'mongoose';

export const connectToDatabase = ({ uri, dbName }: { uri: string; dbName: string }) =>
  mongoose.connect(uri, { dbName });
