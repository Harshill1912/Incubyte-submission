import { EmailAlreadyRegisteredError } from '../../domain/errors';
import { User } from '../../domain/user';
import { NewUser, UserReader, UserWriter } from '../../repositories/user-repository';
import { isUniqueConstraintError, PrismaDb } from './prisma-db';

export class PrismaUserRepository implements UserReader, UserWriter {
  constructor(private readonly db: PrismaDb) {}

  findByEmail(email: string): Promise<User | null> {
    return this.db.user.findUnique({ where: { email } });
  }

  async create(data: NewUser): Promise<User> {
    try {
      return await this.db.user.create({ data });
    } catch (error) {
      // Two registrations with the same email at the same moment: the database's
      // unique index stops the second one even though the service check passed.
      if (isUniqueConstraintError(error)) {
        throw new EmailAlreadyRegisteredError(data.email);
      }
      throw error;
    }
  }
}
