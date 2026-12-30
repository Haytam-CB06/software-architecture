const express = require('express');
const OrderEvent = require('../models/orderEvent.model');
const { fetchCustomerNames } = require('../lib/customerNames');

const router = express.Router();
const DAY_MS = 24 * 60 * 60 * 1000;

const countAndSum = { orders: { $sum: 1 }, revenue: { $sum: { $ifNull: ['$totalAmount', 0] } } };

router.get('/', async (req, res) => {
  const windowDays = Math.min(180, Math.max(1, Number(req.query.days) || 30));
  const since = new Date(Date.now() - windowDays * DAY_MS);

  const [totals, customers, daily, top, recent] = await Promise.all([
    OrderEvent.aggregate([{ $group: { _id: null, ...countAndSum } }]),
    OrderEvent.distinct('userId', { userId: { $ne: null } }),
    OrderEvent.aggregate([
      { $match: { occurredAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$occurredAt' } }, ...countAndSum } },
      { $sort: { _id: 1 } },
      { $project: { _id: 0, day: '$_id', orders: 1, revenue: 1 } },
    ]),
    OrderEvent.aggregate([
      { $match: { userId: { $ne: null } } },
      { $group: { _id: '$userId', ...countAndSum } },
      { $sort: { revenue: -1, orders: -1 } },
      { $limit: 5 },
    ]),
    OrderEvent.find().sort({ occurredAt: -1 }).limit(10).lean(),
  ]);

  const names = await fetchCustomerNames(
    top.map((row) => row._id),
    req.headers.authorization
  );

  res.json({
    summary: {
      totalOrders: totals[0]?.orders ?? 0,
      totalRevenue: totals[0]?.revenue ?? 0,
      uniqueUsers: customers.length,
      windowDays,
    },
    daily,
    topUsers: top.map((row) => ({
      orderUserId: row._id,
      orders: row.orders,
      revenue: row.revenue,
      name: names.get(row._id)?.name ?? null,
      email: names.get(row._id)?.email ?? null,
    })),
    recent: recent.map(({ orderId, userId, totalAmount, status, occurredAt }) => ({
      orderId,
      userId,
      totalAmount,
      status,
      occurredAt,
    })),
  });
});

module.exports = router;
