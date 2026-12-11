import bcrypt from 'bcryptjs';
import { PasswordHasher } from '../services/ports/password-hasher';

/** Hashes passwords with bcrypt. A higher cost is slower and therefore harder to brute-force. */
export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly cost: number = 10) {}

  hash(plain: string): Promise<string> {
    return bcrypt.hash(plain, this.cost);
  }

  verify(plain: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plain, hash);
  }
}
