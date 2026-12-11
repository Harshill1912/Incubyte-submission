import { EmailAlreadyRegisteredError, InvalidCredentialsError } from '../domain/errors';
import { PublicUser, User, toPublicUser } from '../domain/user';
import { UserReader, UserWriter } from '../repositories/user-repository';
import { PasswordHasher } from './ports/password-hasher';
import { TokenService } from './ports/token-service';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

export class AuthService {
  constructor(
    private readonly users: UserReader & UserWriter,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const email = normaliseEmail(input.email);
    if (await this.users.findByEmail(email)) {
      throw new EmailAlreadyRegisteredError(email);
    }

    const user = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash: await this.hasher.hash(input.password),
      role: 'user',
    });

    return this.toAuthResult(user);
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(normaliseEmail(input.email));
    if (!user || !(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    return this.toAuthResult(user);
  }

  private toAuthResult(user: User): AuthResult {
    return {
      user: toPublicUser(user),
      token: this.tokens.issue({ userId: user.id, role: user.role }),
    };
  }
}

/** Emails are compared in lower case without surrounding spaces. */
function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}
