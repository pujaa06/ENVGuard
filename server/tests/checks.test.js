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

describe('check history', () => {
  it('creates a log when a check runs', async () => {
    const token = await signup();
    const project = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Test Project' });
    const projectId = project.body.project._id;

    await request(app).post(`/api/projects/${projectId}/rotate-key`).set(authed(token));

    const apiKey = project.body.project.apiKey;

    await request(app)
      .post('/api/check')
      .set('x-api-key', apiKey)
      .send({ environment: 'production', keys: [] });

    const res = await request(app).get(`/api/projects/${projectId}/checks`).set(authed(token));
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body).toHaveLength(1);
  });

  it('returns newest logs first', async () => {
    const token = await signup();

    // Create two projects
    const proj1 = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Proj1' });
    const proj2 = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Proj2' });

    const id1 = proj1.body.project._id;
    const id2 = proj2.body.project._id;

    // Two checks on proj1
    await request(app)
      .post(`/api/projects/${id1}/rotate-key`)
      .set(authed(token))
      .send();
    await request(app)
      .post(`/api/check`)
      .set('x-api-key', project1.body.project.apiKey)
      .send({ environment: 'prod', keys: [] });

    await request(app)
      .post(`/api/projects/${id1}/rotate-key`)
      .set(authed(token))
      .send();
    await request(app)
      .post(`/api/check`)
      .set('x-api-key', project1.body.project.apiKey)
      .send({ environment: 'prod', keys: [] });

    // One check on proj2
    await request(app)
      .post(`/api/projects/${id2}/rotate-key`)
      .set(authed(token))
      .send();
    await request(app)
      .post(`/api/check`)
      .set('x-api-key', project2.body.project.apiKey)
      .send({ environment: 'prod', keys: [] });

    const res = await request(app).get(`/api/projects/${id1}/checks`).set(authed(token));
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    // newest first
    expect(res.body[0].environment).toBe('prod');
    expect(res.body[1].environment).toBe('prod');
  });

  it('returns 404 for a non-owner', async () => {
    const ownerToken = await signup('owner@test.com');
    const otherToken = await signup('other@test.com');

    const proj = await request(app).post('/api/projects').set(authed(ownerToken)).send({ name: 'Owned Project' });
    const projectId = proj.body.project._id;

    const res = await request(app)
      .get(`/api/projects/${projectId}/checks`)
      .set(authed(otherToken));
    expect(res.status).toBe(404);
  });
});