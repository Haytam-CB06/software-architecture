const http = require('http');
const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../app');
const { connect } = require('../lib/database');
const { handleMessage } = require('../events/orderEventConsumer');
const OrderEvent = require('../models/orderEvent.model');

process.env.JWT_SECRET = 'test-secret';
process.env.ACCOUNTS_URL = 'http://127.0.0.1:47011';
const tokenFor = (role) => `Bearer ${jwt.sign({ sub: 'u1', email: 'admin@example.com', role }, 'test-secret')}`;

const message = (body) => ({ content: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)) });
const newChannel = () => ({ ack: jest.fn(), nack: jest.fn() });
const order = (orderId, extra) => ({
  orderId,
  userId: 5,
  totalAmount: 100,
  status: 'PENDING',
  createdAt: new Date().toISOString(),
  ...extra,
});

let mongo;
beforeAll(async () => {
  // With TEST_MONGO_URI the tests use that server. Without it they download one (about 780 MB, once).
  let uri = process.env.TEST_MONGO_URI;
  if (!uri) {
    mongo = await require('mongodb-memory-server-core').MongoMemoryServer.create();
    uri = mongo.getUri();
  }
  await connect(uri);
  await mongoose.connection.dropDatabase();
  await OrderEvent.init();
});
afterAll(async () => {
  await mongoose.disconnect();
  await mongo?.stop();
});
beforeEach(() => mongoose.connection.db.dropCollection('orderevents').catch(() => {}).then(() => OrderEvent.syncIndexes()));

describe('order messages', () => {
  it('saves an order once, even when the message arrives twice', async () => {
    const channel = newChannel();
    await handleMessage(channel, message(order(1)));
    await handleMessage(channel, message(order(1)));
    expect(channel.ack).toHaveBeenCalledTimes(2);
    expect(await OrderEvent.countDocuments()).toBe(1);
  });

  it.each([
    ['broken JSON', '{oops'],
    ['no order number', { userId: 5 }],
  ])('moves a message with %s to the dead-letter queue', async (_what, body) => {
    const channel = newChannel();
    await handleMessage(channel, message(body));
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, false);
    expect(channel.ack).not.toHaveBeenCalled();
  });

  it('keeps the message in the queue when the database is down', async () => {
    const down = Object.assign(new Error('no server'), { name: 'MongoServerSelectionError' });
    const spy = jest.spyOn(OrderEvent, 'updateOne').mockRejectedValueOnce(down);
    const channel = newChannel();
    await handleMessage(channel, message(order(1)), 1);
    expect(channel.nack).toHaveBeenCalledWith(expect.anything(), false, true);
    spy.mockRestore();
  });
});

describe('order charts', () => {
  const read = (role = 'admin') =>
    request(app).get('/api/insights/orders').set('Authorization', tokenFor(role));

  beforeEach(async () => {
    const channel = newChannel();
    await handleMessage(channel, message(order(1)));
    await handleMessage(channel, message(order(2, { totalAmount: 50 })));
    await handleMessage(channel, message(order(3, { userId: 6, totalAmount: 10 })));
  });

  it('is for admins only', async () => {
    expect((await read('customer')).status).toBe(403);
    expect((await request(app).get('/api/insights/orders')).status).toBe(401);
  });

  it('still works, with numbers instead of names, when accounts is down', async () => {
    const res = await read();
    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({ totalOrders: 3, totalRevenue: 160, uniqueUsers: 2, windowDays: 30 });
    expect(res.body.topUsers[0]).toEqual({ orderUserId: 5, orders: 2, revenue: 150, name: null, email: null });
  });

  it('shows the names it gets from accounts', async () => {
    const accounts = http.createServer((req, res) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify([{ orderUserId: 5, name: 'Demo Customer 1', email: 'demo1@example.com' }]));
    });
    await new Promise((resolve) => {
      accounts.listen(47011, '127.0.0.1', resolve);
    });
    try {
      const res = await read();
      expect(res.body.topUsers.map((user) => user.name)).toEqual(['Demo Customer 1', null]);
    } finally {
      accounts.closeAllConnections();
      await new Promise((resolve) => {
        accounts.close(resolve);
      });
    }
  });
});

describe('audit log', () => {
  it('records who did it, from the login token', async () => {
    const saved = await request(app)
      .post('/api/insights/audit-logs')
      .set('Authorization', tokenFor('admin'))
      .set('X-Request-Id', 'trace-1')
      .send({ action: 'admin.product.delete', target: 'product:9', actor: { email: 'fake@example.com' } });
    expect(saved.status).toBe(201);
    const res = await request(app)
      .get('/api/insights/audit-logs?q=product:9')
      .set('Authorization', tokenFor('admin'));
    expect(res.headers['x-total-count']).toBe('1');
    expect(res.body[0].actor.email).toBe('admin@example.com');
    expect(res.body[0].requestId).toBe('trace-1');
  });
});
