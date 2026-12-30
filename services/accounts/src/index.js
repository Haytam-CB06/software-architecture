// Load .env first: the modules below read process.env when they are required.
require('dotenv').config();

const app = require('./app');
const { connect } = require('./lib/database');

const PORT = process.env.PORT || 4001;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://localhost:27017/accounts';

async function start() {
  await connect(MONGO_URI);
  app.listen(PORT, () => console.log(`Accounts service listening on port ${PORT}`));
}

start().catch((err) => {
  console.error('Accounts could not start:', err.message);
  process.exit(1);
});
