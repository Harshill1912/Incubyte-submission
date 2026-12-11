import { BcryptPasswordHasher } from '../../../src/infrastructure/bcrypt-password-hasher';

describe('BcryptPasswordHasher', () => {
  const hasher = new BcryptPasswordHasher(4); // low cost keeps the test fast

  it('produces a hash that is not the password itself', async () => {
    const hash = await hasher.hash('secret-123');

    expect(hash).not.toContain('secret-123');
    expect(hash.length).toBeGreaterThan(20);
  });

  it('verifies the right password against its hash', async () => {
    const hash = await hasher.hash('secret-123');

    expect(await hasher.verify('secret-123', hash)).toBe(true);
  });

  it('does not verify a wrong password', async () => {
    const hash = await hasher.hash('secret-123');

    expect(await hasher.verify('secret-124', hash)).toBe(false);
  });

  it('gives two different hashes for the same password (random salt)', async () => {
    expect(await hasher.hash('secret-123')).not.toBe(await hasher.hash('secret-123'));
  });
});
