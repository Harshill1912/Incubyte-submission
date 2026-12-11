import { randomUUID } from 'crypto';
import { User } from '../../src/domain/user';
import { NewUser, UserReader, UserWriter } from '../../src/repositories/user-repository';

/** Test double: keeps users in an array instead of a database. */
export class InMemoryUserRepository implements UserReader, UserWriter {
  readonly users: User[] = [];

  async findByEmail(email: string): Promise<User | null> {
    return this.users.find((user) => user.email === email) ?? null;
  }

  async create(data: NewUser): Promise<User> {
    const user: User = { id: randomUUID(), createdAt: new Date(), ...data };
    this.users.push(user);
    return user;
  }
}
