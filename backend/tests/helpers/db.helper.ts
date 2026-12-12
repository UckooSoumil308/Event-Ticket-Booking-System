import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../../src/config/db';
import { env } from '../../src/config/env';

export const connectTestDB = async (): Promise<void> => {
  if (!env.mongodbTestUri) {
    throw new Error('MONGODB_TEST_URI is not set in environment');
  }

  await connectDB(env.mongodbTestUri);
};

export const clearTestDB = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 1) {
    return;
  }

  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
};

export const closeTestDB = async (): Promise<void> => {
  await disconnectDB();
};
