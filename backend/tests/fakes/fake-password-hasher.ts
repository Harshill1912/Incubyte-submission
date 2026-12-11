import { PasswordHasher } from '../../src/services/ports/password-hasher';

/** Test double: a predictable, fast "hash" so tests do not pay for bcrypt. */
export class FakePasswordHasher implements PasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }

  async verify(plain: string, hash: string): Promise<boolean> {
    return hash === `hashed:${plain}`;
  }
}
