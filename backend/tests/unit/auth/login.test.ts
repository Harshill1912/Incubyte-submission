import { AuthService } from '../../../src/services/auth-service';
import { FakePasswordHasher } from '../../fakes/fake-password-hasher';
import { FakeTokenService } from '../../fakes/fake-token-service';
import { InMemoryUserRepository } from '../../fakes/in-memory-user-repository';

describe('AuthService.login', () => {
  let auth: AuthService;

  beforeEach(async () => {
    auth = new AuthService(new InMemoryUserRepository(), new FakePasswordHasher(), new FakeTokenService());
    await auth.register({ name: 'Asha', email: 'asha@example.com', password: 'secret-123' });
  });

  it('returns the user and a token for the right email and password', async () => {
    const result = await auth.login({ email: 'asha@example.com', password: 'secret-123' });

    expect(result.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(JSON.parse(result.token)).toEqual({ userId: result.user.id, role: 'user' });
  });

  it('ignores case and surrounding spaces in the email', async () => {
    const result = await auth.login({ email: ' ASHA@example.com ', password: 'secret-123' });

    expect(result.user.email).toBe('asha@example.com');
  });

  it('rejects a wrong password', async () => {
    await expect(auth.login({ email: 'asha@example.com', password: 'wrong' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });

  it('rejects an unknown email with the same error, so attackers cannot tell which emails exist', async () => {
    await expect(auth.login({ email: 'nobody@example.com', password: 'secret-123' })).rejects.toMatchObject({
      code: 'INVALID_CREDENTIALS',
    });
  });
});
