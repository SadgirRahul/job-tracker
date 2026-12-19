const User = require('../src/models/User');
const Application = require('../src/models/Application');
const db = require('./helpers/db');

const userData = { name: 'Asha', email: 'asha@example.com', password: 'password1' };

beforeAll(async () => {
  await db.connect();
  await User.init(); // wait for the unique email index before testing duplicates
});
afterEach(db.clear);
afterAll(db.close);

describe('User model', () => {
  it('hashes the password and comparePassword accepts the right one, rejects a wrong one', async () => {
    const user = await User.create({ ...userData });
    const hash = user.password;

    // The hash differs from the plain password, and the plain password is not stored.
    expect(hash).not.toBe(userData.password);
    expect(hash.startsWith('$2')).toBe(true);

    expect(await user.comparePassword('password1')).toBe(true);
    expect(await user.comparePassword('wrong-password')).toBe(false);

    // comparePassword works on a document loaded from the database
    // (the password is selected here because comparePassword needs it).
    const loaded = await User.findById(user._id).select('+password');
    expect(await loaded.comparePassword('password1')).toBe(true);
    expect(await loaded.comparePassword('wrong-password')).toBe(false);
  });

  it('hides the password from queries and from JSON', async () => {
    const user = await User.create({ ...userData });

    const queryResult = await User.findById(user._id);
    expect(queryResult.password).toBeUndefined();

    const users = await User.find({ email: user.email });
    expect(users[0].password).toBeUndefined();

    const json = JSON.parse(JSON.stringify(user.toJSON()));
    expect(json).not.toHaveProperty('password');
  });

  it('keeps the password working after changing the name', async () => {
    const user = await User.create({ ...userData });
    user.name = 'Asha Updated';
    await user.save();

    const reloaded = await User.findById(user._id).select('+password');
    expect(await reloaded.comparePassword('password1')).toBe(true);
  });

  it('rejects a short password', async () => {
    const promise = User.create({ ...userData, password: 'short' });
    await expect(promise).rejects.toThrow();
    const err = await promise.catch((e) => e);
    expect(err.message).toContain('password');
  });

  it('rejects a duplicate email', async () => {
    await User.create({ ...userData });
    const promise = User.create({ ...userData, email: 'ASHA@example.com' });
    await expect(promise).rejects.toThrow();
    const err = await promise.catch((e) => e);
    expect(err.code).toBe(11000);
  });
});

describe('Application model', () => {
  let user;

  beforeEach(async () => {
    user = await User.create({ ...userData });
  });

  it('defaults the status to Applied', async () => {
    const app = await Application.create({
      user: user._id,
      company: 'Acme',
      role: 'Engineer',
    });

    expect(app.status).toBe('Applied');
  });

  it('rejects an invalid status', async () => {
    const promise = Application.create({
      user: user._id,
      company: 'Acme',
      role: 'Engineer',
      status: 'NotAStatus',
    });
    await expect(promise).rejects.toThrow();
    const err = await promise.catch((e) => e);
    expect(err.errors.status).toBeDefined();
  });

  it('rejects a missing company', async () => {
    const promise = Application.create({ user: user._id, role: 'Engineer' });
    await expect(promise).rejects.toThrow();
    const err = await promise.catch((e) => e);
    expect(err.errors.company).toBeDefined();
  });

  it('rejects a job link that is not http or https', async () => {
    const promise = Application.create({
      user: user._id,
      company: 'Acme',
      role: 'Engineer',
      jobLink: 'javascript:alert(1)',
    });
    await expect(promise).rejects.toThrow();
    const err = await promise.catch((e) => e);
    expect(err.errors.jobLink).toBeDefined();
  });
});
