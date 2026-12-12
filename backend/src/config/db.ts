import mongoose from 'mongoose';
import { env } from './env';

export const connectDB = async (uri?: string): Promise<typeof mongoose> => {
  const connectionUri = uri ?? env.mongodbUri;

  if (!connectionUri) {
    throw new Error('MongoDB connection URI is not defined');
  }

  return mongoose.connect(connectionUri);
};

export const disconnectDB = async (): Promise<void> => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};
