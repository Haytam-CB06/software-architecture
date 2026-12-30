#!/usr/bin/env node
/* Idempotent local wishlists and order history. Run after product and user seeds. */
const path = require('path');
const serviceDir = path.resolve(__dirname, '..', 'services', 'user-service');
const servicePackage = (name) => require(path.join(serviceDir, 'node_modules', name));
servicePackage('dotenv').config({ path: path.join(serviceDir, '.env') });
const mongoose = servicePackage('mongoose');
const User = require(path.join(serviceDir, 'src', 'models', 'user.model'));

const PRODUCT_URL = (process.env.PRODUCT_SERVICE_URL || 'http://localhost:5001').replace(/\/$/, '');
const ORDER_URL = (process.env.ORDER_SERVICE_URL || 'http://localhost:8080').replace(/\/$/, '');
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/user-service';
const DEMO_EMAILS = [
  'alex.morgan@example.com', 'sarah.khan@example.com',
  'mike.thompson@example.com', 'emma.lopez@example.com',
  'james.reilly@example.com',
];

async function json(url, options = {}) {
  const response = await fetch(url, {
    signal: AbortSignal.timeout(15000),
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!response.ok) throw new Error(`${options.method || 'GET'} ${url} -> ${response.status}`);
  return response.json();
}

async function allProducts() {
  const products = [];
  for (let skip = 0; ; skip += 100) {
    const page = await json(`${PRODUCT_URL}/api/products?skip=${skip}&limit=100`);
    if (!Array.isArray(page)) throw new Error('Product API returned a non-array');
    products.push(...page);
    if (page.length < 100) return products;
  }
}

async function seed() {
  const products = (await allProducts()).filter((p) => p.stock > 0);
  if (products.length < 20) throw new Error('Seed the catalog first; fewer than 20 available products');
  await json(`${ORDER_URL}/api/orders/promotions`); // Existing in-memory promotions.
  await mongoose.connect(MONGO_URI, { serverSelectionTimeoutMS: 5000 });
  let wishlists = 0;
  let orders = 0;
  try {
    const users = await User.find({ email: { $in: DEMO_EMAILS } });
    if (users.length !== DEMO_EMAILS.length) throw new Error('Seed the demo users first');
    for (const [index, user] of users.entries()) {
      if (!Number.isInteger(user.orderUserId)) throw new Error(`Missing orderUserId for ${user.email}`);
      const picks = [products[(index * 7) % products.length], products[(index * 7 + 5) % products.length]];
      if (!user.wishlistProductIds?.length) {
        user.wishlistProductIds = picks.map((p) => p.id);
        await user.save();
        wishlists++;
      }
      const history = await json(`${ORDER_URL}/api/orders/user/${user.orderUserId}`);
      for (let number = 1; number <= 2; number++) {
        const marker = `[MultiShop demo ${number}]`;
        if (history.some((order) => (order.shippingAddress || '').startsWith(marker))) continue;
        const product = picks[number - 1];
        const order = await json(`${ORDER_URL}/api/orders`, {
          method: 'POST',
          body: JSON.stringify({
            userId: user.orderUserId,
            shippingAddress: `${marker} 123 Example Street, Demo City`,
            items: [{ productId: product.id, quantity: 1, unitPrice: product.price, category: product.category }],
          }),
        });
        if (number === 1) {
          const payment = await json(`${ORDER_URL}/api/orders/${order.id}/payment-intent`, { method: 'POST' });
          await json(`${ORDER_URL}/api/orders/${order.id}/payment-webhook`, {
            method: 'POST', body: JSON.stringify({ paymentReference: payment.paymentReference, status: 'succeeded' }),
          });
        }
        orders++;
      }
    }
    console.log(`Demo extras: ${wishlists} wishlists initialized, ${orders} orders created; promotions are provided by order service.`);
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error(`Demo extras failed: ${error.message}`);
  process.exitCode = 1;
});
