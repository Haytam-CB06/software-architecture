// Load .env first: the modules below read process.env when they are required.
require('dotenv').config();

const app = require('./app');
const { connect } = require('./lib/database');
const { startConsumer } = require('./events/orderEventConsumer');

const PORT = process.env.PORT || 4002;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/insights';

async function start() {
  await connect(MONGO_URI);
  app.listen(PORT, () => console.log(`Insights service listening on port ${PORT}`));
  await startConsumer(process.env.RABBIT_URL);
}

start().catch((err) => {
  console.error('Insights could not start:', err.message);
  process.exit(1);
});
