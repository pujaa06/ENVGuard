process.env.JWT_SECRET = 'test_secret';

const request = require('supertest');
const app = require('../src/app');
const { connectTestDB, clearDB, closeDB } = require('./helpers');

beforeAll(connectTestDB);
beforeEach(clearDB);
afterAll(closeDB);

async function signup(email = 'a@test.com') {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'password123' });
  return res.body.token;
}
const authed = (token) => ({ Authorization: `Bearer ${token}` });
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// A project that already has a "production" environment with two keys.
async function setupProject(token) {
  const res = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Shop API' });
  const project = res.body.project;
  await request(app)
    .put(`/api/projects/${project._id}/environments/production`)
    .set(authed(token))
    .send({ keys: ['DB_URL', 'API_KEY'] });
  return project;
}

const runCheck = (apiKey, keys) =>
  request(app).post('/api/check').set('x-api-key', apiKey).send({ environment: 'production', keys });

describe('deploy check history', () => {
  it('creates a log when a check runs', async () => {
    const token = await signup();
    const project = await setupProject(token);

    const check = await runCheck(project.apiKey, ['DB_URL', 'API_KEY']);
    expect(check.status).toBe(200);

    const res = await request(app).get(`/api/projects/${project._id}/checks`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(1);
    expect(res.body[0].environment).toBe('production');
    expect(res.body[0].ok).toBe(true);
    expect(res.body[0].missing).toEqual([]);
  });

  it('lists the newest check first', async () => {
    const token = await signup();
    const project = await setupProject(token);

    await runCheck(project.apiKey, ['DB_URL', 'API_KEY']); // passes (older)
    await wait(15);
    const failing = await runCheck(project.apiKey, ['DB_URL']); // fails, API_KEY missing (newer)
    expect(failing.status).toBe(422);

    const res = await request(app).get(`/api/projects/${project._id}/checks`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body[0].ok).toBe(false);
    expect(res.body[0].missing).toEqual(['API_KEY']);
    expect(res.body[1].ok).toBe(true);
  });

  it('returns 404 for another user', async () => {
    const ownerToken = await signup('owner@test.com');
    const otherToken = await signup('other@test.com');
    const project = await setupProject(ownerToken);

    const res = await request(app).get(`/api/projects/${project._id}/checks`).set(authed(otherToken));
    expect(res.status).toBe(404);
  });
});