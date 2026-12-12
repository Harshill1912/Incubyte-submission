import { api, bearer, prisma, resetDatabase } from './support/test-app';

describe('Auth API', () => {
  beforeEach(resetDatabase);
  afterAll(() => prisma.$disconnect());

  const asha = { name: 'Asha', email: 'asha@example.com', password: 'password-123' };

  describe('POST /api/auth/register', () => {
    it('creates a normal user and returns it with a token', async () => {
      const response = await api().post('/api/auth/register').send(asha);

      expect(response.status).toBe(201);
      expect(response.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
      expect(response.body.user).not.toHaveProperty('passwordHash');
      expect(response.body.token).toEqual(expect.any(String));
    });

    it('stores the password as a hash in the database', async () => {
      await api().post('/api/auth/register').send(asha);

      const stored = await prisma.user.findUniqueOrThrow({ where: { email: 'asha@example.com' } });
      expect(stored.passwordHash).not.toContain('password-123');
    });

    it('never creates an admin, even when the request asks for it', async () => {
      const response = await api()
        .post('/api/auth/register')
        .send({ ...asha, role: 'admin' });

      expect(response.body.user.role).toBe('user');
    });

    it('rejects an email that is already registered with 409', async () => {
      await api().post('/api/auth/register').send(asha);

      const response = await api().post('/api/auth/register').send(asha);

      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe('EMAIL_ALREADY_REGISTERED');
      expect(response.body.error.message).toEqual(expect.any(String));
    });

    it.each([
      ['a missing name', { ...asha, name: '' }],
      ['an invalid email', { ...asha, email: 'not-an-email' }],
      ['a password shorter than 8 characters', { ...asha, password: 'short' }],
    ])('rejects %s with 400', async (_label, body) => {
      const response = await api().post('/api/auth/register').send(body);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(await prisma.user.count()).toBe(0);
    });

    it('rejects a body that is not valid JSON with 400', async () => {
      const response = await api()
        .post('/api/auth/register')
        .set('Content-Type', 'application/json')
        .send('{ this is not json');

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('INVALID_JSON');
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await api().post('/api/auth/register').send(asha);
    });

    it('returns the user and a token for the right credentials', async () => {
      const response = await api().post('/api/auth/login').send({ email: asha.email, password: asha.password });

      expect(response.status).toBe(200);
      expect(response.body.user).toMatchObject({ email: 'asha@example.com', role: 'user' });
      expect(response.body.token).toEqual(expect.any(String));
    });

    it('rejects a wrong password with 401', async () => {
      const response = await api().post('/api/auth/login').send({ email: asha.email, password: 'wrong-password' });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });

    it('rejects an unknown email with 401', async () => {
      const response = await api().post('/api/auth/login').send({ email: 'nobody@example.com', password: 'password-123' });

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('unknown routes', () => {
    it('answers 404 with a JSON error', async () => {
      const response = await api().get('/api/does-not-exist').set(bearer('anything'));

      expect(response.status).toBe(404);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });
});
