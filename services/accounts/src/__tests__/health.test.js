const request = require('supertest');
const app = require('../app');

describe('accounts without a database', () => {
  it('reports itself as down', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: 'down', service: 'accounts', database: 'down' });
  });

  it('answers login fast with 503 instead of hanging', async () => {
    require('mongoose').set('bufferCommands', false);
    const started = Date.now();
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'someone@example.com', password: 'MyPlace-student-26' });
    expect(res.status).toBe(503);
    expect(Date.now() - started).toBeLessThan(3000);
  });
});

describe('checks before anything is saved', () => {
  it.each([
    ['no name', { email: 'a@b.co', password: 'MyPlace-student-26' }],
    ['a bad email', { name: 'A', email: 'not-an-email', password: 'MyPlace-student-26' }],
    ['a short password', { name: 'A', email: 'a@b.co', password: 'short' }],
  ])('refuses to register with %s', async (_what, body) => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
  });

  it('keeps customers out of the admin routes', async () => {
    process.env.JWT_SECRET = 'test-secret';
    const token = require('jsonwebtoken').sign({ sub: '1', role: 'customer' }, 'test-secret');
    const res = await request(app).get('/api/auth/admin/users').set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});
