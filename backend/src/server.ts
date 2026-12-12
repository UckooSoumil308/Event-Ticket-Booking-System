import { app } from './app';
import { connectDB } from './config/db';
import { env } from './config/env';

const startServer = async (): Promise<void> => {
  await connectDB(env.mongodbUri);
  app.listen(env.port, () => {
    console.log(`Server running on port ${env.port}`);
  });
};

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
