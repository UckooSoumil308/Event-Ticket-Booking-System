import bcrypt from 'bcryptjs';
import { User, UserRole } from '../../src/models/user.model';
import {
  AuthResponseDTO,
  BCRYPT_SALT_ROUNDS,
  signAuthToken,
  toUserDTO,
} from '../../src/services/auth.service';

export interface TestUserOverrides {
  name?: string;
  email?: string;
  password?: string;
}

const createAccountAndToken = async (
  role: UserRole,
  overrides: TestUserOverrides = {}
): Promise<AuthResponseDTO> => {
  const defaultEmail =
    role === 'admin' ? 'admin@example.com' : 'user@example.com';
  const defaultName = role === 'admin' ? 'Test Admin' : 'Test User';
  const password = overrides.password ?? 'Password123!';

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const user = await User.create({
    name: overrides.name ?? defaultName,
    email: (overrides.email ?? defaultEmail).trim().toLowerCase(),
    passwordHash,
    role,
  });

  return {
    user: toUserDTO(user),
    token: signAuthToken(user),
  };
};

export const createTestUserAndToken = (
  overrides: TestUserOverrides = {}
): Promise<AuthResponseDTO> => createAccountAndToken('user', overrides);

export const createTestAdminAndToken = (
  overrides: TestUserOverrides = {}
): Promise<AuthResponseDTO> => createAccountAndToken('admin', overrides);
