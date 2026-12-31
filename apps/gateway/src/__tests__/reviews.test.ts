import request from 'supertest';
import { app } from '../app';
import { resetBreakers } from '../lib/upstream';
import { FakeService, startFakeService, tokenFor } from './fakeService';

describe('writing a review', () => {
  let services: FakeService[];

  const start = async (paidAt: string | null) => {
    resetBreakers();
    services = [
      await startFakeService(47001, (fake) => {
        fake.get('/api/auth/me', (_req, res) => res.json({ name: 'Real Name', isActive: true }));
      }),
      await startFakeService(47003, (fake) => {
        fake.post('/api/products/3/reviews', (req, res) => res.status(201).json(req.body));
      }),
      await startFakeService(47004, (fake) => {
        fake.get('/api/orders/user/5', (_req, res) => res.json([{ paidAt, items: [{ productId: 3 }] }]));
      }),
    ];
  };
  afterEach(() => Promise.all(services.map((service) => service.stop())));

  const cheat = { author_name: 'Somebody Else', verified_purchase: true, rating: 4, comment: 'Good' };
  const write = () =>
    request(app).post('/api/products/3/reviews').set('Authorization', tokenFor({ orderUserId: 5 })).send(cheat);

  it('needs a login', async () => {
    await start(null);
    expect((await request(app).post('/api/products/3/reviews').send(cheat)).status).toBe(401);
  });

  it('takes the name from accounts, not from the browser', async () => {
    await start(null);
    const res = await write();
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ author_name: 'Real Name', verified_purchase: false, rating: 4, comment: 'Good' });
  });

  it('says "bought it here" after a paid order', async () => {
    await start('2026-12-01T10:00:00Z');
    expect((await write()).body.verified_purchase).toBe(true);
  });
});
