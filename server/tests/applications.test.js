const request = require('supertest');
const app = require('../src/app');
const User = require('../src/models/User');
const Application = require('../src/models/Application');
const db = require('./helpers/db');

const asha = { name: 'Asha', email: 'asha@example.com', password: 'password1' };
const bob = { name: 'Bob', email: 'bob@example.com', password: 'password1' };

const register = async (userData) => {
  const res = await request(app).post('/api/auth/register').send(userData);
  return res.body.token;
};

const createApplication = (token, body) =>
  request(app).post('/api/applications').set('Authorization', `Bearer ${token}`).send(body);

const listApplications = (token, query = '') =>
  request(app).get(`/api/applications${query}`).set('Authorization', `Bearer ${token}`);

beforeAll(async () => {
  await db.connect();
  await User.init();
});
afterEach(db.clear);
afterAll(db.close);

describe('POST /api/applications', () => {
  let token;
  beforeEach(async () => {
    token = await register(asha);
  });

  it('creates an application for the logged-in user', async () => {
    const res = await createApplication(token, {
      company: 'Acme',
      role: 'Engineer',
      jobLink: 'https://acme.com/jobs/1',
    });

    expect(res.status).toBe(201);
    expect(res.body.company).toBe('Acme');
    expect(res.body.role).toBe('Engineer');
    expect(res.body.status).toBe('Applied');
    expect(res.body.user.toString()).toBe((await User.findOne({ email: asha.email }))._id.toString());
  });

  it('never accepts user from the request body', async () => {
    const bobToken = await register(bob);
    const res = await createApplication(bobToken, {
      company: 'Acme',
      role: 'Engineer',
      user: (await User.findOne({ email: asha.email }))._id,
    });

    expect(res.status).toBe(201);
    const apps = await Application.find();
    expect(apps.length).toBe(1);
    expect(apps[0].user.toString()).toBe((await User.findOne({ email: bob.email }))._id.toString());
  });

  it('rejects invalid status', async () => {
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', status: 'NotAStatus' });
    expect(res.status).toBe(400);
  });

  it('rejects missing company', async () => {
    const res = await createApplication(token, { role: 'Engineer' });
    expect(res.status).toBe(400);
  });

  it('rejects non-http job link', async () => {
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', jobLink: 'javascript:alert(1)' });
    expect(res.status).toBe(400);
  });

  it('saves the applied and follow-up dates', async () => {
    const res = await createApplication(token, {
      company: 'Acme',
      role: 'Engineer',
      appliedDate: '2026-11-01',
      followUpDate: '2026-12-25',
    });

    expect(res.status).toBe(201);
    const saved = await Application.findById(res.body._id);
    expect(saved.appliedDate).toEqual(new Date('2026-11-01'));
    expect(saved.followUpDate).toEqual(new Date('2026-12-25'));
  });

  it.each([
    ['appliedDate', 'banana'],
    ['appliedDate', '2026-02-30'],
    ['followUpDate', '25/12/2026'],
    ['followUpDate', 20261225],
  ])('rejects an invalid %s: %j', async (field, value) => {
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', [field]: value });

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual([field]);
  });

  it('treats blank optional fields as not provided', async () => {
    const blank = { jobLink: '', notes: '', appliedDate: '', followUpDate: '' };
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', ...blank });

    expect(res.status).toBe(201);
    expect(res.body).toHaveProperty('appliedDate'); // falls back to the default, now
    expect(res.body).not.toHaveProperty('followUpDate');
    expect(res.body).not.toHaveProperty('jobLink');
    expect(res.body).not.toHaveProperty('notes');
  });

  it('rejects a request without a token', async () => {
    const res = await request(app).post('/api/applications').send({ company: 'Acme', role: 'Engineer' });
    expect(res.status).toBe(401);
  });
});

describe('GET /api/applications', () => {
  let ashaToken;
  let bobToken;

  beforeEach(async () => {
    ashaToken = await register(asha);
    bobToken = await register(bob);

    // Asha's applications
    await Application.create({
      user: (await User.findOne({ email: asha.email }))._id,
      company: 'Acme',
      role: 'Engineer',
      status: 'Applied',
      appliedDate: new Date('2024-01-01'),
    });
    await Application.create({
      user: (await User.findOne({ email: asha.email }))._id,
      company: 'Globex',
      role: 'Designer',
      status: 'Interview',
      appliedDate: new Date('2024-02-01'),
    });
    // Bob's application
    await Application.create({
      user: (await User.findOne({ email: bob.email }))._id,
      company: 'BobCorp',
      role: 'Manager',
      status: 'Applied',
      appliedDate: new Date('2024-03-01'),
    });
  });

  it('returns only the logged-in user\'s applications', async () => {
    const res = await listApplications(ashaToken);
    const ashaUser = (await User.findOne({ email: asha.email }))._id.toString();

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body.every((app) => app.user.toString() === ashaUser)).toBe(true);
  });

  it('never returns another user\'s applications', async () => {
    const res = await listApplications(ashaToken);
    const bobCompany = res.body.find((app) => app.company === 'BobCorp');
    expect(bobCompany).toBeUndefined();
  });

  it('filters by status', async () => {
    const res = await listApplications(ashaToken, '?status=Interview');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].company).toBe('Globex');
  });

  it('searches company case-insensitively', async () => {
    const res = await listApplications(ashaToken, '?search=ACME');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].company).toBe('Acme');
  });

  it('searches role case-insensitively', async () => {
    const res = await listApplications(ashaToken, '?search=engiNEer');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].role).toBe('Engineer');
  });

  it('escapes regex characters in search', async () => {
    await Application.create({
      user: (await User.findOne({ email: asha.email }))._id,
      company: 'Test.Corp',
      role: 'Dev',
      status: 'Applied',
    });

    const res = await listApplications(ashaToken, '?search=Test.Corp');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(1);
    expect(res.body[0].company).toBe('Test.Corp');
  });

  it.each(['.*', '(', '['])('treats %s in a search as plain text', async (search) => {
    const res = await listApplications(ashaToken, `?search=${encodeURIComponent(search)}`);

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('combines search and status', async () => {
    const match = await listApplications(ashaToken, '?search=globex&status=Interview');
    const noMatch = await listApplications(ashaToken, '?search=globex&status=Applied');

    expect(match.body.length).toBe(1);
    expect(noMatch.body.length).toBe(0);
  });

  it.each([
    ['status', '?status=Nope'],
    ['sort', '?sort=sideways'],
    ['search', '?search=a&search=b'],
    ['status', '?status=OA&status=Offer'],
    ['sort', '?sort=newest&sort=oldest'],
  ])('rejects an invalid %s: %s', async (field, queryString) => {
    const res = await listApplications(ashaToken, queryString);

    expect(res.status).toBe(400);
    expect(res.body.errors.map((e) => e.field)).toEqual([field]);
  });

  it('ignores blank filters', async () => {
    const res = await listApplications(ashaToken, '?status=&search=&sort=');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
  });

  it('rejects a request without a token', async () => {
    expect((await request(app).get('/api/applications')).status).toBe(401);
  });

  it('sorts newest first by default', async () => {
    const res = await listApplications(ashaToken);

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].company).toBe('Globex');
    expect(res.body[1].company).toBe('Acme');
  });

  it('sorts oldest first when requested', async () => {
    const res = await listApplications(ashaToken, '?sort=oldest');

    expect(res.status).toBe(200);
    expect(res.body.length).toBe(2);
    expect(res.body[0].company).toBe('Acme');
    expect(res.body[1].company).toBe('Globex');
  });
});
