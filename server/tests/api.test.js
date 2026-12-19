const request = require('supertest');
process.env.JWT_SECRET = 'test_secret';
const app = require('../src/app');
const { connectTestDB, clearDB, closeDB } = require('./helpers');

beforeAll(connectTestDB);
beforeEach(clearDB);
afterAll(closeDB);

// Small helpers to keep the tests short.
async function signup(email = 'a@test.com') {
  const res = await request(app).post('/api/auth/register').send({ email, password: 'password123' });
  return res.body.token;
}
const authed = (token) => ({ Authorization: `Bearer ${token}` });

async function projectWithEnvs(token) {
  const p = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Shop API' });
  const id = p.body.project._id;
  await request(app).put(`/api/projects/${id}/environments/dev`).set(authed(token)).send({ keys: ['DB_URL', 'API_KEY', 'DEBUG'] });
  await request(app).put(`/api/projects/${id}/environments/production`).set(authed(token)).send({ keys: ['DB_URL', 'API_KEY'] });
  return { id, apiKey: p.body.project.apiKey };
}

describe('auth', () => {
  it('registers, then logs in', async () => {
    const reg = await request(app).post('/api/auth/register').send({ email: 'x@test.com', password: 'password123' });
    expect(reg.status).toBe(201);
    expect(reg.body.token).toBeDefined();
    expect(reg.body.user.passwordHash).toBeUndefined();

    const login = await request(app).post('/api/auth/login').send({ email: 'x@test.com', password: 'password123' });
    expect(login.status).toBe(200);
  });

  it('rejects a short password and a bad email', async () => {
    const short = await request(app).post('/api/auth/register').send({ email: 'x@test.com', password: '123' });
    expect(short.status).toBe(400);
    const bad = await request(app).post('/api/auth/register').send({ email: 'nope', password: 'password123' });
    expect(bad.status).toBe(400);
  });

  it('rejects a duplicate email', async () => {
    await signup('dup@test.com');
    const again = await request(app).post('/api/auth/register').send({ email: 'dup@test.com', password: 'password123' });
    expect(again.status).toBe(409);
  });

  it('rejects a wrong password', async () => {
    await signup('w@test.com');
    const res = await request(app).post('/api/auth/login').send({ email: 'w@test.com', password: 'wrongpass1' });
    expect(res.status).toBe(401);
  });

  it('blocks project routes without a token', async () => {
    const res = await request(app).get('/api/projects');
    expect(res.status).toBe(401);
  });
});

describe('projects and environments', () => {
  it('creates and lists projects', async () => {
    const token = await signup();
    const create = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Shop API' });
    expect(create.status).toBe(201);
    expect(create.body.project.apiKey).toMatch(/^eg_/);

    const list = await request(app).get('/api/projects').set(authed(token));
    expect(list.body.projects).toHaveLength(1);
  });

  it('rejects an empty project name and a duplicate name', async () => {
    const token = await signup();
    const empty = await request(app).post('/api/projects').set(authed(token)).send({ name: ' ' });
    expect(empty.status).toBe(400);
    await request(app).post('/api/projects').set(authed(token)).send({ name: 'Same' });
    const dup = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Same' });
    expect(dup.status).toBe(409);
  });

  it('saves only key names and refuses values', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    const bad = await request(app).put(`/api/projects/${id}/environments/staging`).set(authed(token)).send({ keys: ['TOKEN=abc'] });
    expect(bad.status).toBe(400);
  });

  it('updates an environment instead of duplicating it', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    await request(app).put(`/api/projects/${id}/environments/dev`).set(authed(token)).send({ keys: ['ONLY_ONE'] });
    const detail = await request(app).get(`/api/projects/${id}`).set(authed(token));
    const devEnvs = detail.body.environments.filter((e) => e.name === 'dev');
    expect(devEnvs).toHaveLength(1);
    expect(devEnvs[0].keys).toEqual(['ONLY_ONE']);
  });

  it('returns 400 for a malformed id and 404 for an unknown one', async () => {
    const token = await signup();
    const bad = await request(app).get('/api/projects/not-an-id').set(authed(token));
    expect(bad.status).toBe(400);
    const missing = await request(app).get('/api/projects/64b7f0c2a1b2c3d4e5f60718').set(authed(token));
    expect(missing.status).toBe(404);
  });

  it("does not let one user see another user's project", async () => {
    const owner = await signup('owner@test.com');
    const other = await signup('other@test.com');
    const { id } = await projectWithEnvs(owner);
    const res = await request(app).get(`/api/projects/${id}`).set(authed(other));
    expect(res.status).toBe(404);
  });

  it('deletes a project', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    const del = await request(app).delete(`/api/projects/${id}`).set(authed(token));
    expect(del.status).toBe(200);
    const after = await request(app).get(`/api/projects/${id}`).set(authed(token));
    expect(after.status).toBe(404);
  });
});

describe('matrix and compare', () => {
  it('builds the matrix', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    const res = await request(app).get(`/api/projects/${id}/matrix`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.environments).toEqual(['dev', 'production']);
    expect(res.body.driftCount).toBe(1);
  });

  it('compares two environments', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    const res = await request(app).get(`/api/projects/${id}/compare?a=dev&b=production`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body.onlyInA).toEqual(['DEBUG']);
    expect(res.body.onlyInB).toEqual([]);
  });

  it('validates compare input', async () => {
    const token = await signup();
    const { id } = await projectWithEnvs(token);
    const missing = await request(app).get(`/api/projects/${id}/compare?a=dev`).set(authed(token));
    expect(missing.status).toBe(400);
    const same = await request(app).get(`/api/projects/${id}/compare?a=dev&b=dev`).set(authed(token));
    expect(same.status).toBe(400);
    const unknown = await request(app).get(`/api/projects/${id}/compare?a=dev&b=nope`).set(authed(token));
    expect(unknown.status).toBe(404);
  });
});

describe('pipeline check', () => {
  it('passes when all expected keys are sent', async () => {
    const token = await signup();
    const { apiKey } = await projectWithEnvs(token);
    const res = await request(app).post('/api/check').set('x-api-key', apiKey).send({ environment: 'production', keys: ['DB_URL', 'API_KEY', 'NEW_THING'] });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.extra).toEqual(['NEW_THING']);
  });

  it('fails with 422 and lists the missing keys', async () => {
    const token = await signup();
    const { apiKey } = await projectWithEnvs(token);
    const res = await request(app).post('/api/check').set('x-api-key', apiKey).send({ environment: 'production', keys: ['DB_URL'] });
    expect(res.status).toBe(422);
    expect(res.body.missing).toEqual(['API_KEY']);
  });

  it('rejects a missing or wrong api key', async () => {
    const none = await request(app).post('/api/check').send({ environment: 'production', keys: [] });
    expect(none.status).toBe(401);
    const wrong = await request(app).post('/api/check').set('x-api-key', 'eg_wrong').send({ environment: 'production', keys: [] });
    expect(wrong.status).toBe(401);
  });

  it('returns 404 for an environment that is not set up', async () => {
    const token = await signup();
    const { apiKey } = await projectWithEnvs(token);
    const res = await request(app).post('/api/check').set('x-api-key', apiKey).send({ environment: 'qa', keys: [] });
    expect(res.status).toBe(404);
  });

  it('stops working after the key is rotated', async () => {
    const token = await signup();
    const { id, apiKey } = await projectWithEnvs(token);
    await request(app).post(`/api/projects/${id}/rotate-key`).set(authed(token));
    const res = await request(app).post('/api/check').set('x-api-key', apiKey).send({ environment: 'production', keys: [] });
    expect(res.status).toBe(401);
  });
});

describe('general errors', () => {
  it('answers health checks', async () => {
    const res = await request(app).get('/api/health');
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('returns JSON for unknown API routes and bad JSON bodies', async () => {
    const unknown = await request(app).get('/api/nothing');
    expect(unknown.status).toBe(404);
    const badJson = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{oops');
    expect(badJson.status).toBe(400);
  });
});
