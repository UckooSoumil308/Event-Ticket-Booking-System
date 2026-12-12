import bcrypt from 'bcryptjs';
import jwt, { SignOptions } from 'jsonwebtoken';
import { env } from '../config/env';
import { AppError } from '../middlewares/error.middleware';
import { IUser, UserRole } from '../models/user.model';
import { userRepository, UserRepository } from '../repositories/user.repository';
import { LoginInput, RegisterInput } from '../validators/auth.validator';

export interface UserDTO {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponseDTO {
  user: UserDTO;
  token: string;
}

export const BCRYPT_SALT_ROUNDS = 10;

/**
 * Maps a User Mongoose document to a safe public DTO without passwordHash.
 */
export const toUserDTO = (user: IUser): UserDTO => ({
  id: user._id.toString(),
  name: user.name,
  email: user.email,
  role: user.role,
});

/**
 * Signs a JWT containing the user's identifier, email, and role.
 */
export const signAuthToken = (user: IUser): string => {
  const payload = {
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
  };

  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions['expiresIn'],
  };

  return jwt.sign(payload, env.jwtSecret, options);
};

export class AuthService {
  constructor(private readonly users: UserRepository = userRepository) {}

  async register(input: RegisterInput): Promise<AuthResponseDTO> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const existing = await this.users.findByEmail(normalizedEmail);
    if (existing) {
      throw new AppError('Email is already registered', 409);
    }

    const passwordHash = await bcrypt.hash(input.password, BCRYPT_SALT_ROUNDS);
    // Always enforce the default 'user' role on public registration to prevent privilege escalation.
    const user = await this.users.create({
      name: input.name.trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'user',
    });

    return {
      user: toUserDTO(user),
      token: signAuthToken(user),
    };
  }

  async login(input: LoginInput): Promise<AuthResponseDTO> {
    const normalizedEmail = input.email.trim().toLowerCase();
    const user = await this.users.findByEmail(normalizedEmail);
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const isPasswordValid = await bcrypt.compare(input.password, user.passwordHash);
    if (!isPasswordValid) {
      throw new AppError('Invalid email or password', 401);
    }

    return {
      user: toUserDTO(user),
      token: signAuthToken(user),
    };
  }

  async getProfile(userId: string): Promise<UserDTO> {
    const user = await this.users.findById(userId);
    if (!user) {
      throw new AppError('User not found', 404);
    }

    return toUserDTO(user);
  }
}

export const authService = new AuthService();
