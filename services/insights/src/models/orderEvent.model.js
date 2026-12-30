const mongoose = require('mongoose');

/**
 * This service's own copy of what it needs to know about each order. The real
 * order lives in MySQL and belongs to orders. Having a copy means the charts
 * never have to query another service's database.
 */
const orderEventSchema = new mongoose.Schema({
  eventType: { type: String, required: true, enum: ['order.placed'] },
  orderId: { type: Number, required: true },
  userId: { type: Number, index: true },
  totalAmount: { type: Number, default: 0 },
  status: { type: String },
  occurredAt: { type: Date, required: true, index: true },
  receivedAt: { type: Date, default: Date.now },
});

// One row per order, even if the same message arrives twice.
orderEventSchema.index({ eventType: 1, orderId: 1 }, { unique: true });

module.exports = mongoose.model('OrderEvent', orderEventSchema);
