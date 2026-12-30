/* Adds the demo accounts. Safe to run again: existing accounts are left alone. */
require('dotenv').config();

const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const { connect } = require('./lib/database');
const { nextOrderUserId } = require('./lib/orderUserId');
const User = require('./models/user.model');

const CUSTOMER_PASSWORD = 'MyPlace-student-26';
const DEMO_ACCOUNTS = [
  { name: 'Demo Admin', email: 'admin@shop.test', password: 'MyPlace-admin-26', role: 'admin' },
  ...Array.from({ length: 12 }, (_, i) => ({
    name: `Demo Customer ${i + 1}`,
    email: `customer${i + 1}@shop.test`,
    password: CUSTOMER_PASSWORD,
  })),
  // For showing what a switched-off account sees.
  { name: 'Demo Customer (off)', email: 'inactive@shop.test', password: CUSTOMER_PASSWORD, isActive: false },
];

async function seed() {
  await connect(process.env.MONGO_URI || 'mongodb://localhost:27017/accounts');
  let added = 0;
  for (const { password, ...account } of DEMO_ACCOUNTS) {
    if (await User.exists({ email: account.email })) continue;
    await User.create({
      ...account,
      passwordHash: await bcrypt.hash(password, 10),
      orderUserId: await nextOrderUserId(),
    });
    added += 1;
  }
  console.log(`accounts: ${added} demo accounts added`);
}

seed()
  .catch((err) => {
    console.error(`accounts: demo accounts not added: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
