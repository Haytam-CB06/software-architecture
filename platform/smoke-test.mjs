// Walks through the running shop like a customer, an admin and a cheater.
// Needs the demo data:  node platform/smoke-test.mjs
const GATEWAY = process.env.GATEWAY || 'http://localhost:4000';
let failed = 0;

function check(what, ok, detail = '') {
  console.log(`${ok ? 'ok  ' : 'FAIL'}  ${what}${ok ? '' : `  ${JSON.stringify(detail)}`}`);
  if (!ok) failed += 1;
}

async function call(method, path, { token, body, headers } = {}) {
  const response = await fetch(GATEWAY + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  return { status: response.status, headers: response.headers, data: text ? JSON.parse(text) : null };
}

const login = async (email, password) =>
  (await call('POST', '/api/auth/login', { body: { email, password } })).data;
const stockOf = async (id) => (await call('GET', `/api/products/${id}`)).data.stock;

const admin = await login('admin@shop.test', 'MyPlace-admin-26');
const other = await login('customer2@shop.test', 'MyPlace-student-26');

// A new customer
const email = `smoke-${Date.now()}@shop.test`;
const registered = await call('POST', '/api/auth/register', {
  body: { name: 'Smoke Test', email, password: 'MyPlace-student-26' },
});
check('register', registered.status === 201, registered);
const customer = await login(email, 'MyPlace-student-26');
check('sign in', Boolean(customer.token));

// Finding and saving a product
const found = await call('GET', '/api/products?q=kettel');
check('search finds "kettle" when misspelled (Elasticsearch)', found.data[0]?.name.includes('kettle'), found.data);
const kettle = found.data[0] ?? (await call('GET', '/api/products?q=kettle')).data[0];
const saved = await call('POST', `/api/auth/wishlist/${kettle.id}`, { token: customer.token });
check('save to wishlist', saved.data.wishlistProductIds.includes(kettle.id), saved);

// Buying, with a fake price and a fake buyer in the request
const before = await stockOf(kettle.id);
const bought = await call('POST', '/api/orders', {
  token: customer.token,
  body: {
    userId: 1,
    couponCode: 'welcome10',
    shippingAddress: 'Demo dorm, room 12',
    items: [{ productId: kettle.id, quantity: 2, unitPrice: 0.01 }],
  },
});
const order = bought.data;
check('order is saved', bought.status === 201, bought);
check('fake price is ignored', order.items?.[0].unitPrice === kettle.price * 1, order.items);
check('fake buyer is ignored', order.userId === customer.user.orderUserId, order.userId);
check('promo code takes 10% off', Math.abs(order.totalAmount - kettle.price * 2 * 0.9) < 0.01, order.totalAmount);
check('stock went down by 2', (await stockOf(kettle.id)) === before - 2);

const badCode = await call('POST', '/api/orders', {
  token: customer.token,
  body: { couponCode: 'NOPE', items: [{ productId: kettle.id, quantity: 1 }] },
});
check('wrong promo code is refused with a reason', badCode.status === 400 && badCode.data.message, badCode);
check('and its stock came back', (await stockOf(kettle.id)) === before - 2);

// Changing your mind before paying
const extra = await call('POST', '/api/orders', {
  token: customer.token,
  body: { items: [{ productId: kettle.id, quantity: 1 }], shippingAddress: 'Demo dorm, room 12' },
});
const cancelled = await call('POST', `/api/orders/${extra.data.id}/cancel`, { token: customer.token });
check('customer cancels an unpaid order', cancelled.data.status === 'CANCELLED', cancelled);
check('and its stock came back', (await stockOf(kettle.id)) === before - 2);
const early = await call('POST', `/api/orders/${order.id}/shipment`, {
  token: admin.token,
  body: { trackingId: 'SMOKE-0', status: 'SHIPPED' },
});
check('an unpaid order cannot be sent', early.status === 400, early);

// Other people's orders
check('nobody can read an order without a login', (await call('GET', `/api/orders/${order.id}`)).status === 401);
check(
  'another customer cannot read it',
  (await call('GET', `/api/orders/${order.id}`, { token: other.token })).status === 403
);
check(
  'another customer cannot pay it',
  (await call('POST', `/api/orders/${order.id}/payment-intent`, { token: other.token })).status === 403
);

// Paying and shipping
const payment = await call('POST', `/api/orders/${order.id}/payment-intent`, { token: customer.token });
const paid = await call('POST', `/api/orders/${order.id}/payment-webhook`, {
  token: customer.token,
  body: { paymentReference: payment.data.paymentReference, status: 'succeeded' },
});
check('customer pays', paid.data.status === 'PAID', paid);
const tooLate = await call('POST', `/api/orders/${order.id}/cancel`, { token: customer.token });
check('a paid order cannot be cancelled', tooLate.status === 400, tooLate);

// A review, with a fake name in the request
const review = await call('POST', `/api/products/${kettle.id}/reviews`, {
  token: customer.token,
  body: { author_name: 'Somebody Else', rating: 5, comment: 'Boils fast.' },
});
check('review shows the real name', review.data.author_name === 'Smoke Test', review);
check('and that the kettle was bought here', review.data.verified_purchase === true, review);
await call('DELETE', `/api/products/reviews/${review.data.id}`, { token: admin.token });
const shipped = await call('POST', `/api/orders/${order.id}/shipment`, {
  token: admin.token,
  body: { trackingId: 'SMOKE-1', status: 'SHIPPED' },
});
check('admin ships it', shipped.data.status === 'SHIPPED', shipped);
check('customer cannot open admin pages', (await call('GET', '/api/orders', { token: customer.token })).status === 403);

// Switched off by the admin, while the login is still valid
const me = (await call('GET', '/api/auth/me', { token: customer.token })).data;
await call('PATCH', `/api/auth/admin/users/${me._id}`, { token: admin.token, body: { isActive: false } });
const refused = await call('POST', '/api/orders', {
  token: customer.token,
  body: { items: [{ productId: kettle.id, quantity: 1 }] },
});
check('a switched-off customer cannot order', refused.status === 403, refused);

// Insights: filled by RabbitMQ and by the gateway, both a moment later
await new Promise((resolve) => {
  setTimeout(resolve, 1500);
});
const charts = await call('GET', '/api/auth/admin/analytics/orders', { token: admin.token });
check('the paid order reached the charts', charts.data.recent?.some((row) => row.orderId === order.id), charts);
check('the cancelled order did not', !charts.data.recent?.some((row) => row.orderId === extra.data.id), charts);
check('charts show customer names', charts.data.topUsers?.every((row) => row.name), charts.data.topUsers);
const audit = await call('GET', `/api/auth/admin/audit-logs?q=order:${order.id}`, { token: admin.token });
check('the audit log knows who shipped it', audit.data[0]?.actor?.email === 'admin@shop.test', audit);

const ops = await call('GET', '/api/admin/ops/overview', { token: admin.token });
check('every service reports up', Object.values(ops.data.services).every((state) => state === 'up'), ops.data);

console.log(failed ? `\n${failed} checks failed` : '\nAll checks passed');
process.exitCode = failed ? 1 : 0;
