import { AuthService } from '../../../src/services/auth-service';
import { FakePasswordHasher } from '../../fakes/fake-password-hasher';
import { FakeTokenService } from '../../fakes/fake-token-service';
import { InMemoryUserRepository } from '../../fakes/in-memory-user-repository';

describe('AuthService.register', () => {
  let users: InMemoryUserRepository;
  let auth: AuthService;

  beforeEach(() => {
    users = new InMemoryUserRepository();
    auth = new AuthService(users, new FakePasswordHasher(), new FakeTokenService());
  });

  const validInput = { name: 'Asha', email: 'asha@example.com', password: 'secret-123' };

  it('creates a normal user and returns it without the password hash', async () => {
    const result = await auth.register(validInput);

    expect(result.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(result.user.id).toEqual(expect.any(String));
    expect(result.user).not.toHaveProperty('passwordHash');
  });

  it('stores a hash of the password, never the password itself', async () => {
    await auth.register(validInput);

    expect(users.users[0].passwordHash).toBe('hashed:secret-123');
  });

  it('returns a token that identifies the new user and their role', async () => {
    const result = await auth.register(validInput);

    expect(JSON.parse(result.token)).toEqual({ userId: result.user.id, role: 'user' });
  });

  it('treats emails as case-insensitive by storing them in lower case', async () => {
    const result = await auth.register({ ...validInput, email: '  Asha@Example.COM ' });

    expect(result.user.email).toBe('asha@example.com');
  });

  it('rejects an email that is already registered', async () => {
    await auth.register(validInput);

    await expect(auth.register({ ...validInput, name: 'Someone else' })).rejects.toMatchObject({
      code: 'EMAIL_ALREADY_REGISTERED',
    });
    expect(users.users).toHaveLength(1);
  });
});
