const OrderEvent = require('../models/orderEvent.model');

class BadEventError extends Error {}

/**
 * Saves one "order placed" event. RabbitMQ may deliver the same message twice,
 * so this updates by order number instead of adding a new row each time.
 */
async function saveOrderPlaced(event) {
  const orderId = Number(event?.orderId);
  if (!Number.isInteger(orderId) || orderId <= 0) throw new BadEventError('orderId is missing');
  const occurredAt = event.createdAt ? new Date(event.createdAt) : new Date();
  if (Number.isNaN(occurredAt.getTime())) throw new BadEventError('createdAt is not a date');

  await OrderEvent.updateOne(
    { eventType: 'order.placed', orderId },
    {
      $set: {
        userId: event.userId != null ? Number(event.userId) : null,
        totalAmount: Number(event.totalAmount) || 0,
        status: typeof event.status === 'string' ? event.status : null,
        occurredAt,
      },
      $setOnInsert: { receivedAt: new Date() },
    },
    { upsert: true }
  );
}

module.exports = { saveOrderPlaced, BadEventError };
