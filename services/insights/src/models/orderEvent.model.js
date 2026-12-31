const mongoose = require('mongoose');

/**
 * This service's own copy of what it needs to know about each paid order. The real
 * order lives in MySQL and belongs to orders. Having a copy means the charts
 * never have to query another service's database.
 */
const orderEventSchema = new mongoose.Schema({
  orderId: { type: Number, required: true },
  userId: { type: Number, index: true },
  totalAmount: { type: Number, default: 0 },
  occurredAt: { type: Date, required: true, index: true },
  receivedAt: { type: Date, default: Date.now },
});

// One row per order, even if the same message arrives twice.
orderEventSchema.index({ orderId: 1 }, { unique: true });

module.exports = mongoose.model('OrderEvent', orderEventSchema);
