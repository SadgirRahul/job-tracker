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

const getStats = (token) =>
  request(app).get('/api/applications/stats').set('Authorization', `Bearer ${token}`);

const getApplication = (token, id) =>
  request(app).get(`/api/applications/${id}`).set('Authorization', `Bearer ${token}`);

const updateApplication = (token, id, body) =>
  request(app).patch(`/api/applications/${id}`).set('Authorization', `Bearer ${token}`).send(body);

const deleteApplication = (token, id) =>
  request(app).delete(`/api/applications/${id}`).set('Authorization', `Bearer ${token}`);

const followUpError = {
  message: 'Validation failed',
  errors: [{ field: 'followUpDate', message: 'Follow-up date cannot be before the applied date' }],
};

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

  it('rejects a follow-up date before the applied date', async () => {
    const dates = { appliedDate: '2026-11-02', followUpDate: '2026-11-01' };
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', ...dates });

    expect(res.status).toBe(400);
    expect(res.body).toEqual(followUpError);
    expect(await Application.countDocuments()).toBe(0);
  });

  it('compares the follow-up date with today when no applied date is sent', async () => {
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', followUpDate: '2000-01-01' });

    expect(res.status).toBe(400);
    expect(res.body).toEqual(followUpError);
  });

  it.each([
    ['the same day', '2026-11-01'],
    ['an earlier time on the same day', '2026-11-01T18:00:00Z'],
  ])('allows a follow-up on %s', async (_, appliedDate) => {
    const dates = { appliedDate, followUpDate: '2026-11-01' };
    const res = await createApplication(token, { company: 'Acme', role: 'Engineer', ...dates });

    expect(res.status).toBe(201);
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

describe('GET /api/applications/stats', () => {
  const allZero = { Applied: 0, OA: 0, Interview: 0, Offer: 0, Rejected: 0 };

  let ashaToken;
  let ashaId;
  let bobId;

  // Saved directly, because the API rejects a follow-up date before the applied date.
  const add = (user, details) => Application.create({ user, company: 'Acme', role: 'Engineer', ...details });

  beforeEach(async () => {
    ashaToken = await register(asha);
    await register(bob);
    ashaId = (await User.findOne({ email: asha.email }))._id;
    bobId = (await User.findOne({ email: bob.email }))._id;
  });

  it('counts applications by status, including statuses with none', async () => {
    await add(ashaId, { status: 'Applied' });
    await add(ashaId, { status: 'Applied' });
    await add(ashaId, { status: 'Interview' });
    await add(ashaId, { status: 'Rejected' });

    const res = await getStats(ashaToken);

    expect(res.status).toBe(200);
    expect(res.body.total).toBe(4);
    expect(res.body.byStatus).toEqual({ ...allZero, Applied: 2, Interview: 1, Rejected: 1 });
  });

  it('returns zeros for a user with no applications', async () => {
    const res = await getStats(ashaToken);

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ total: 0, byStatus: allZero, followUps: [] });
  });

  it('never includes another user\'s applications', async () => {
    await add(ashaId, { company: 'Globex', status: 'Interview', followUpDate: '2026-12-25' });
    await add(bobId, { company: 'BobCorp', status: 'Applied', followUpDate: '2026-12-20' });
    await add(bobId, { company: 'BobCorp', status: 'Interview' });

    const res = await getStats(ashaToken);

    expect(res.body.total).toBe(1);
    expect(res.body.byStatus).toEqual({ ...allZero, Interview: 1 });
    expect(res.body.followUps.map((a) => a.company)).toEqual(['Globex']);
  });

  it('lists open follow-ups, earliest first', async () => {
    await add(ashaId, { company: 'Last', status: 'Interview', followUpDate: '2026-12-25' });
    await add(ashaId, { company: 'First', status: 'Applied', followUpDate: '2020-01-01' });
    await add(ashaId, { company: 'Middle', status: 'OA', followUpDate: '2026-12-20' });
    await add(ashaId, { company: 'Offered', status: 'Offer', followUpDate: '2026-12-21' });
    await add(ashaId, { company: 'Closed', status: 'Rejected', followUpDate: '2026-12-22' });
    await add(ashaId, { company: 'No date', status: 'Applied' });

    const res = await getStats(ashaToken);

    expect(res.body.followUps.map((a) => a.company)).toEqual(['First', 'Middle', 'Last']);
    expect(res.body.total).toBe(6); // the others are still counted
  });

  it('returns each follow-up as a whole application', async () => {
    const { id } = await add(ashaId, { followUpDate: '2026-12-20', notes: 'Referred by Sam' });

    const res = await getStats(ashaToken);

    expect(res.body.followUps).toEqual([(await getApplication(ashaToken, id)).body]);
  });

  it('rejects a request without a token', async () => {
    expect((await request(app).get('/api/applications/stats')).status).toBe(401);
  });
});

describe('/api/applications/:id', () => {
  const details = {
    company: 'Acme',
    role: 'Engineer',
    status: 'OA',
    appliedDate: '2026-11-10',
    followUpDate: '2026-11-20',
    jobLink: 'https://acme.com/jobs/1',
    notes: 'Referred by Sam',
  };

  let ashaToken;
  let bobToken;
  let id;

  // The application as stored, for checking what a request did or did not change.
  const saved = () => Application.findById(id).lean();

  beforeEach(async () => {
    ashaToken = await register(asha);
    bobToken = await register(bob);
    id = (await createApplication(ashaToken, details)).body._id;
  });

  describe.each([
    ['GET', getApplication],
    ['PATCH', (token, appId) => updateApplication(token, appId, { company: 'Changed' })],
    ['DELETE', deleteApplication],
  ])('%s', (method, send) => {
    it('returns 404 for another user\'s application and leaves it unchanged', async () => {
      const before = await saved();
      const res = await send(bobToken, id);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: 'Application not found' });
      expect(await saved()).toEqual(before);
    });

    it.each([
      ['an unknown id', '507f1f77bcf86cd799439011'],
      ['an invalid id', 'not-an-id'],
    ])('returns 404 for %s', async (_, badId) => {
      const res = await send(ashaToken, badId);

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ message: 'Application not found' });
    });

    it('rejects a request without a token', async () => {
      const res = await request(app)[method.toLowerCase()](`/api/applications/${id}`);

      expect(res.status).toBe(401);
      expect(await saved()).not.toBeNull();
    });
  });

  it('GET returns the application', async () => {
    const res = await getApplication(ashaToken, id);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      ...details,
      _id: id,
      appliedDate: '2026-11-10T00:00:00.000Z',
      followUpDate: '2026-11-20T00:00:00.000Z',
    });
  });

  it('DELETE removes only that application and returns no body', async () => {
    const other = await createApplication(ashaToken, { company: 'Globex', role: 'Designer' });
    const res = await deleteApplication(ashaToken, id);

    expect(res.status).toBe(204);
    expect(res.text).toBe('');
    expect((await Application.find()).map((a) => a.id)).toEqual([other.body._id]);
  });

  describe('PATCH', () => {
    it('changes only the fields that were sent and returns the result', async () => {
      const before = await saved();
      const res = await updateApplication(ashaToken, id, { status: 'Interview', notes: '  Call on Monday ' });

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({ _id: id, company: 'Acme', status: 'Interview', notes: 'Call on Monday' });
      expect(await saved()).toEqual({
        ...before,
        status: 'Interview',
        notes: 'Call on Monday',
        updatedAt: expect.any(Date),
      });
    });

    it('can change every editable field', async () => {
      const changes = {
        company: 'Globex',
        role: 'Designer',
        status: 'Offer',
        appliedDate: '2026-12-01',
        followUpDate: '2026-12-05',
        jobLink: 'http://globex.com/jobs/2',
        notes: 'New notes',
      };
      const res = await updateApplication(ashaToken, id, changes);

      expect(res.status).toBe(200);
      expect(await saved()).toMatchObject({
        ...changes,
        appliedDate: new Date('2026-12-01'),
        followUpDate: new Date('2026-12-05'),
      });
    });

    it.each([
      ['an empty body', {}],
      ['no body', undefined],
    ])('changes nothing when sent %s', async (_, body) => {
      const before = await saved();
      const res = await updateApplication(ashaToken, id, body);

      expect(res.status).toBe(200);
      expect(await saved()).toEqual(before);
    });

    it('never changes the owner', async () => {
      const before = await saved();
      const bobId = (await User.findOne({ email: bob.email })).id;
      const res = await updateApplication(ashaToken, id, { user: bobId, company: 'Globex' });

      expect(res.status).toBe(200);
      expect(await saved()).toMatchObject({ user: before.user, company: 'Globex' });
    });

    it.each([
      ['company', '', 'Company is required'],
      ['company', '   ', 'Company is required'],
      ['role', '', 'Role is required'],
      ['role', '   ', 'Role is required'],
      ['status', '', 'Invalid status'],
      ['appliedDate', '', 'Applied date is required'],
      ['appliedDate', '   ', 'Applied date is required'],
    ])('rejects a blank %s: %j', async (field, value, message) => {
      const before = await saved();
      const res = await updateApplication(ashaToken, id, { [field]: value });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Validation failed', errors: [{ field, message }] });
      expect(await saved()).toEqual(before);
    });

    it.each(['jobLink', 'notes', 'followUpDate'])('clears %s when it is blank', async (field) => {
      const { [field]: removed, ...rest } = await saved();
      const res = await updateApplication(ashaToken, id, { [field]: '' });

      expect(removed).toBeDefined();
      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty(field);
      expect(await saved()).toEqual({ ...rest, updatedAt: expect.any(Date) });
    });

    it.each([
      ['company', 'a'.repeat(101), 'Company cannot be longer than 100 characters'],
      ['role', 'a'.repeat(101), 'Role cannot be longer than 100 characters'],
      ['notes', 'a'.repeat(2001), 'Notes cannot be longer than 2000 characters'],
      ['status', 'Nope', 'Invalid status'],
      ['jobLink', 'javascript:alert(1)', 'Job link must be a valid http or https URL'],
      ['appliedDate', '2026-02-30', 'Applied date must be a valid date (YYYY-MM-DD)'],
      ['followUpDate', 'banana', 'Follow-up date must be a valid date (YYYY-MM-DD)'],
      ['notes', null, 'Notes must be a string'],
    ])('applies the same limits as create to %s', async (field, value, message) => {
      const before = await saved();
      const res = await updateApplication(ashaToken, id, { [field]: value });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ message: 'Validation failed', errors: [{ field, message }] });
      expect(await saved()).toEqual(before);
    });

    // Saved dates: applied 10 November, follow-up 20 November.
    it.each([
      ['both dates', { appliedDate: '2026-12-02', followUpDate: '2026-12-01' }],
      ['only a follow-up before the saved applied date', { followUpDate: '2026-11-09' }],
      ['only an applied date after the saved follow-up', { appliedDate: '2026-11-21' }],
    ])('rejects dates in the wrong order: %s', async (_, dates) => {
      const before = await saved();
      const res = await updateApplication(ashaToken, id, dates);

      expect(res.status).toBe(400);
      expect(res.body).toEqual(followUpError);
      expect(await saved()).toEqual(before);
    });

    it.each([
      ['both dates', { appliedDate: '2026-12-01T18:00:00Z', followUpDate: '2026-12-01' }],
      ['only the follow-up date', { followUpDate: '2026-11-10' }],
      ['only the applied date', { appliedDate: '2026-11-20T18:00:00Z' }],
    ])('allows both dates on the same day: %s', async (_, dates) => {
      expect((await updateApplication(ashaToken, id, dates)).status).toBe(200);
    });

    it('allows a later applied date when the follow-up date is cleared', async () => {
      const res = await updateApplication(ashaToken, id, { appliedDate: '2026-12-01', followUpDate: '' });

      expect(res.status).toBe(200);
      expect(res.body).not.toHaveProperty('followUpDate');
    });

    describe('when the saved dates are already in the wrong order', () => {
      beforeEach(() => Application.updateOne({ _id: id }, { followUpDate: new Date('2026-11-01') }));

      it('still allows changes to other fields', async () => {
        const res = await updateApplication(ashaToken, id, { status: 'Rejected' });

        expect(res.status).toBe(200);
        expect(res.body.status).toBe('Rejected');
      });

      it('rejects a date that leaves them in the wrong order, even if it is unchanged', async () => {
        const res = await updateApplication(ashaToken, id, { followUpDate: '2026-11-01' });

        expect(res.status).toBe(400);
        expect(res.body).toEqual(followUpError);
      });
    });
  });
});
