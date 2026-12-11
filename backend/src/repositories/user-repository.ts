import { Role, User } from '../domain/user';

export interface NewUser {
  name: string;
  email: string;
  passwordHash: string;
  role: Role;
}

export interface UserReader {
  findByEmail(email: string): Promise<User | null>;
}

export interface UserWriter {
  create(data: NewUser): Promise<User>;
}
