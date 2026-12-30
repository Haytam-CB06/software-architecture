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
});
