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

async function projectId(token) {
  const res = await request(app).post('/api/projects').set(authed(token)).send({ name: 'Shop API' });
  return res.body.project._id;
}

describe('environment name validation', () => {
  it('rejects an invalid name with an invalid character', async () => {
    const token = await signup();
    const id = await projectId(token);
    const res = await request(app).put(`/api/projects/${id}/environments/Prod!`).set(authed(token)).send({ keys: [] });
    expect(res.status).toBe(400);
  });

  it('rejects a name that is too short', async () => {
    const token = await signup();
    const id = await projectId(token);
    const res = await request(app).put(`/api/projects/${id}/environments/a`).set(authed(token)).send({ keys: [] });
    expect(res.status).toBe(400);
  });

  it('rejects a name longer than 30 characters', async () => {
    const token = await signup();
    const id = await projectId(token);
    const longName = 'a'.repeat(31);
    const res = await request(app).put(`/api/projects/${id}/environments/${longName}`).set(authed(token)).send({ keys: [] });
    expect(res.status).toBe(400);
  });

  it('accepts a valid name', async () => {
    const token = await signup();
    const id = await projectId(token);
    const res = await request(app).put(`/api/projects/${id}/environments/staging`).set(authed(token)).send({ keys: [] });
    expect(res.status).toBe(200);
  });
});
