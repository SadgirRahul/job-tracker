const request = require('supertest');
const jwt = require('jsonwebtoken');
const app = require('../src/app');
const User = require('../src/models/User');
const db = require('./helpers/db');

const asha = { name: 'Asha', email: 'asha@example.com', password: 'password1' };

const register = (body = asha) => request(app).post('/api/auth/register').send(body);
const login = (body) => request(app).post('/api/auth/login').send(body);
const me = (token) => request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  await db.connect();
  await User.init(); // wait for the unique email index before testing duplicates
});
afterEach(db.clear);
afterAll(db.close);

describe('POST /api/auth/register', () => {
  it('creates a user and returns a working token, without the password', async () => {
    const res = await register();

    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com' });
    expect(res.body.user).not.toHaveProperty('password');
    expect((await me(res.body.token)).status).toBe(200);
  });

  it('rejects an email that is already registered, ignoring case', async () => {
    await register();
    const res = await register({ ...asha, email: 'ASHA@example.com' });

    expect(res.status).toBe(409);
    expect(await User.countDocuments()).toBe(1);
  });

  it.each([
    ['name', { name: '   ' }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: ['asha@example.com'] }],
    ['password', { password: 'short' }],
    ['password', { password: 'a'.repeat(73) }],
  ])('rejects an invalid %s: %j', async (field, change) => {
    const res = await register({ ...asha, ...change });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual([field]);
  });

  it('rejects a request with no body', async () => {
    const res = await request(app).post('/api/auth/register');

    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveLength(3);
  });
});

describe('POST /api/auth/login', () => {
  beforeEach(() => register());

  it('logs in with the right password and returns a working token', async () => {
    const res = await login({ email: 'Asha@Example.com', password: asha.password });

    expect(res.status).toBe(200);
    expect(res.body.user).not.toHaveProperty('password');
    expect((await me(res.body.token)).status).toBe(200);
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const wrongPassword = await login({ email: asha.email, password: 'wrong-password' });
    const unknownEmail = await login({ email: 'nobody@example.com', password: asha.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });

  it('rejects query objects sent in place of text', async () => {
    const res = await login({ email: { $gt: '' }, password: { $gt: '' } });

    expect(res.status).toBe(400);
  });
});

describe('GET /api/auth/me', () => {
  it('returns the logged-in user', async () => {
    const { body } = await register();
    const res = await me(body.token);

    expect(res.body.user).toMatchObject({ _id: body.user._id, email: asha.email });
    expect(res.body.user).not.toHaveProperty('password');
  });

  it('rejects a request without a token', async () => {
    expect((await request(app).get('/api/auth/me')).status).toBe(401);
  });

  it('rejects tokens that are malformed, expired or signed with another secret', async () => {
    const { body } = await register();
    const id = body.user._id;
    const expired = jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: -1 });
    const forged = jwt.sign({ id }, 'another-secret');

    for (const token of ['nonsense', expired, forged]) {
      expect((await me(token)).status).toBe(401);
    }
  });

  it('rejects a valid token whose account was deleted', async () => {
    const { body } = await register();
    await User.deleteMany({});

    expect((await me(body.token)).status).toBe(401);
  });
});

describe('error handling', () => {
  it('returns JSON for an unknown route', async () => {
    const res = await request(app).get('/api/nope');

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ message: 'Route not found: GET /api/nope' });
  });

  it('returns a 400 for malformed JSON', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email":');

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('message');
  });
});
