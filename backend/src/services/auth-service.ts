import { EmailAlreadyRegisteredError, InvalidCredentialsError } from '../domain/errors';
import { PublicUser, toPublicUser } from '../domain/user';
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
    const email = input.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new EmailAlreadyRegisteredError(email);
    }

    const user = await this.users.create({
      name: input.name.trim(),
      email,
      passwordHash: await this.hasher.hash(input.password),
      role: 'user',
    });

    return {
      user: toPublicUser(user),
      token: this.tokens.issue({ userId: user.id, role: user.role }),
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email.trim().toLowerCase());
    if (!user || !(await this.hasher.verify(input.password, user.passwordHash))) {
      throw new InvalidCredentialsError();
    }

    return {
      user: toPublicUser(user),
      token: this.tokens.issue({ userId: user.id, role: user.role }),
    };
  }
}
