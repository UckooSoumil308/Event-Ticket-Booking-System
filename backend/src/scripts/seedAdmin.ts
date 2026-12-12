import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db';
import { env } from '../config/env';
import { userRepository } from '../repositories/user.repository';
import { BCRYPT_SALT_ROUNDS } from '../services/auth.service';

/**
 * Idempotently creates the default Admin account from environment variables.
 * Safe to run multiple times without creating duplicate accounts.
 */
const seedAdmin = async (): Promise<void> => {
  if (!env.adminEmail || !env.adminPassword) {
    throw new Error('ADMIN_EMAIL and ADMIN_PASSWORD must be set in .env');
  }

  const normalizedEmail = env.adminEmail.trim().toLowerCase();

  await connectDB(env.mongodbUri);

  try {
    const existing = await userRepository.findByEmail(normalizedEmail);
    if (existing) {
      console.log(`Admin account already exists for ${normalizedEmail}`);
      return;
    }

    const passwordHash = await bcrypt.hash(env.adminPassword, BCRYPT_SALT_ROUNDS);
    await userRepository.create({
      name: env.adminName,
      email: normalizedEmail,
      passwordHash,
      role: 'admin',
    });

    console.log(`Admin account created successfully for ${normalizedEmail}`);
  } finally {
    await disconnectDB();
  }
};

seedAdmin().catch((err: unknown) => {
  console.error('Failed to seed admin account:', err);
  process.exit(1);
});
