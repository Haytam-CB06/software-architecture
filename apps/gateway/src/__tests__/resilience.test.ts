import request from 'supertest';
import { app } from '../app';
import { resetBreakers } from '../lib/upstream';
import { FakeService, startFakeService, tokenFor } from './fakeService';

describe('when a service is in trouble', () => {
  let fake: FakeService | undefined;
  beforeEach(resetBreakers);
  afterEach(async () => {
    await fake?.stop();
    fake = undefined;
  });

  it('gives up on a service that never answers', async () => {
    fake = await startFakeService(47003, (app) => {
      app.get('/api/products', () => undefined);
    });
    const started = Date.now();
    const res = await request(app).get('/api/products');
    expect(res.status).toBe(503);
    expect(Date.now() - started).toBeLessThan(1000);
  });

  it('stops calling after three failures', async () => {
    fake = await startFakeService(47003, (app) => {
      app.get('/api/products', (_req, res) => {
        res.status(503).json({ message: 'database down' });
      });
    });
    for (let i = 0; i < 5; i += 1) await request(app).get('/api/products');
    expect(fake.calls).toHaveLength(3);
  });

  it('shows in the overview which services are down', async () => {
    fake = await startFakeService(47003, (app) => {
      app.get('/health', (_req, res) => {
        res.json({ status: 'ok' });
      });
    });
    const res = await request(app)
      .get('/api/admin/ops/overview')
      .set('Authorization', tokenFor({ role: 'admin' }));
    expect(res.body.services).toEqual({ accounts: 'down', catalog: 'up', orders: 'down', insights: 'down' });
  });
});

describe('reading orders', () => {
  let orders: FakeService;
  beforeEach(async () => {
    resetBreakers();
    orders = await startFakeService(47004, (app) => {
      app.get('/api/orders/:id', (_req, res) => {
        res.json({ id: 1, userId: 5 });
      });
    });
  });
  afterEach(() => orders.stop());

  it.each([
    ['nobody', undefined, 401],
    ['another customer', { orderUserId: 6 }, 403],
    ['the owner', { orderUserId: 5 }, 200],
    ['an admin', { orderUserId: 1, role: 'admin' }, 200],
  ])('as %s', async (_who, user, expected) => {
    const call = request(app).get('/api/orders/1');
    if (user) call.set('Authorization', tokenFor(user));
    expect((await call).status).toBe(expected);
  });
});

it('does not let the browser skip the review author check', async () => {
  resetBreakers();
  const catalog = await startFakeService(47003, (app) => {
    app.put('/api/products/1/reviews/2', (req, res) => {
      res.json(req.query);
    });
  });
  const res = await request(app).put('/api/products/1/reviews/2?force=true&x=1').send({ rating: 1 });
  await catalog.stop();
  expect(res.body).toEqual({ x: '1' });
});
