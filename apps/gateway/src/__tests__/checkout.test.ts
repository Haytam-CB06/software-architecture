import request from 'supertest';
import { app } from '../app';
import { resetBreakers } from '../lib/upstream';
import { FakeService, startFakeService, tokenFor } from './fakeService';

describe('placing an order', () => {
  let catalog: FakeService;
  let orders: FakeService | undefined;
  let stock: number;

  beforeEach(async () => {
    resetBreakers();
    stock = 10;
    catalog = await startFakeService(47003, (fake) => {
      fake.post('/api/products/reserve', (req, res) => {
        const [line] = req.body.items;
        if (line.quantity > stock) return res.status(409).json({ detail: { message: 'Insufficient stock' } });
        stock -= line.quantity;
        res.json({ reserved: true, items: [{ ...line, unitPrice: 250, category: 'Study' }] });
      });
      fake.post('/api/products/release', (req, res) => {
        stock += req.body.items[0].quantity;
        res.json({ released: true });
      });
    });
  });

  afterEach(async () => {
    await catalog.stop();
    await orders?.stop();
    orders = undefined;
  });

  const startOrders = async (status: number) => {
    orders = await startFakeService(47004, (fake) => {
      fake.post('/api/orders', (req, res) => res.status(status).json({ id: 7, ...req.body }));
    });
  };
  const buy = (body: object) =>
    request(app).post('/api/orders').set('Authorization', tokenFor({ orderUserId: 5 })).send(body);

  it('needs a login', async () => {
    const res = await request(app).post('/api/orders').send({ items: [{ productId: 1, quantity: 1 }] });
    expect(res.status).toBe(401);
    expect(stock).toBe(10);
  });

  it('uses the catalog price and the logged-in buyer, not what the browser says', async () => {
    await startOrders(201);
    const res = await buy({ userId: 999, items: [{ productId: 1, quantity: 2, unitPrice: 0.01 }] });
    expect(res.status).toBe(201);
    expect(res.body.userId).toBe(5);
    expect(res.body.items).toEqual([{ productId: 1, quantity: 2, unitPrice: 250, category: 'Study' }]);
    expect(stock).toBe(8);
  });

  it('refuses when there is not enough stock, without calling orders', async () => {
    await startOrders(201);
    const res = await buy({ items: [{ productId: 1, quantity: 11 }] });
    expect(res.status).toBe(409);
    expect(orders?.calls).toHaveLength(0);
  });

  it('puts the stock back when orders refuses the order', async () => {
    await startOrders(400);
    const res = await buy({ items: [{ productId: 1, quantity: 3 }], couponCode: 'NOPE' });
    expect(res.status).toBe(400);
    expect(stock).toBe(10);
  });

  it('puts the stock back when orders is down', async () => {
    const res = await buy({ items: [{ productId: 1, quantity: 3 }] });
    expect(res.status).toBe(503);
    expect(res.body.service).toBe('orders');
    expect(stock).toBe(10);
  });

  it('refuses a customer who was switched off after signing in', async () => {
    await startOrders(201);
    const accounts = await startFakeService(47001, (fake) => {
      fake.get('/api/auth/me', (_req, res) => res.json({ name: 'Demo Customer', isActive: false }));
    });
    const res = await buy({ items: [{ productId: 1, quantity: 1 }] });
    await accounts.stop();
    expect(res.status).toBe(403);
    expect(stock).toBe(10);
    expect(orders?.calls).toHaveLength(0);
  });
});

describe('cancelling an order', () => {
  let released: unknown[];
  let services: FakeService[];

  const start = async (cancelStatus: number) => {
    resetBreakers();
    released = [];
    const items = [{ id: 1, productId: 4, quantity: 2, unitPrice: 250 }];
    services = [
      await startFakeService(47003, (fake) => {
        fake.post('/api/products/release', (req, res) => {
          released.push(req.body.items);
          res.json({ released: true });
        });
      }),
      await startFakeService(47004, (fake) => {
        fake.get('/api/orders/7', (_req, res) => res.json({ id: 7, userId: 5, items }));
        fake.post('/api/orders/7/cancel', (_req, res) => res.status(cancelStatus).json({ id: 7, items }));
      }),
    ];
  };
  afterEach(() => Promise.all(services.map((service) => service.stop())));
  const cancel = (orderUserId: number) =>
    request(app).post('/api/orders/7/cancel').set('Authorization', tokenFor({ orderUserId }));

  it('puts the stock back', async () => {
    await start(200);
    expect((await cancel(5)).status).toBe(200);
    expect(released).toEqual([[{ productId: 4, quantity: 2 }]]);
  });

  it('leaves the stock alone when orders says no', async () => {
    await start(400);
    expect((await cancel(5)).status).toBe(400);
    expect(released).toEqual([]);
  });

  it('is only for your own order', async () => {
    await start(200);
    expect((await cancel(6)).status).toBe(403);
    expect(released).toEqual([]);
  });
});
