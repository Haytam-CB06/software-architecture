import request from 'supertest';
import { app } from '../app';

describe('gateway basics', () => {
  it('answers its own health check and keeps the request id', async () => {
    const res = await request(app).get('/health').set('X-Request-Id', 'test-request-1');
    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBe('test-request-1');
    expect(res.body).toEqual({ status: 'ok', service: 'gateway' });
  });

  it('does not expose the internal stock routes', async () => {
    const res = await request(app).post('/api/products/release').send({ items: [] });
    expect(res.status).toBe(404);
  });
});
