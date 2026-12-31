const OrderEvent = require('../models/orderEvent.model');

class BadEventError extends Error {}

/**
 * Saves one "order paid" event. RabbitMQ may deliver the same message twice,
 * so this updates by order number instead of adding a new row each time.
 */
async function saveOrderPaid(event) {
  const orderId = Number(event?.orderId);
  if (!Number.isInteger(orderId) || orderId <= 0) throw new BadEventError('orderId is missing');
  const paidAt = event.paidAt ? new Date(event.paidAt) : new Date();
  if (Number.isNaN(paidAt.getTime())) throw new BadEventError('paidAt is not a date');

  await OrderEvent.updateOne(
    { orderId },
    {
      $set: {
        userId: event.userId != null ? Number(event.userId) : null,
        totalAmount: Number(event.totalAmount) || 0,
        occurredAt: paidAt,
      },
      $setOnInsert: { receivedAt: new Date() },
    },
    { upsert: true }
  );
}

module.exports = { saveOrderPaid, BadEventError };
