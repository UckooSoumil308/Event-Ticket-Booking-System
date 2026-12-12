import { IUser, User, UserRole } from '../models/user.model';

export interface CreateUserData {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
}

export class UserRepository {
  async findByEmail(email: string): Promise<IUser | null> {
    return User.findOne({ email: email.trim().toLowerCase() }).exec();
  }

  async findById(id: string): Promise<IUser | null> {
    return User.findById(id).exec();
  }

  async create(data: CreateUserData): Promise<IUser> {
    const user = new User(data);
    return user.save();
  }
}

export const userRepository = new UserRepository();
