const express = require('express');
const requestLog = require('./lib/requestLog');
const errorHandler = require('./lib/errors');
const { isDatabaseUp } = require('./lib/database');
const { requireAuth, requireAdmin } = require('./middleware/auth');

const app = express();
app.use(requestLog);
app.use(express.json());

app.get('/health', async (req, res) => {
  const up = await isDatabaseUp();
  res.status(up ? 200 : 503).json({
    status: up ? 'ok' : 'down',
    service: 'insights',
    database: up ? 'up' : 'down',
  });
});

app.use('/api/insights', requireAuth, requireAdmin);
app.use('/api/insights/orders', require('./routes/orders'));
app.use('/api/insights/audit-logs', require('./routes/auditLogs'));
app.use(errorHandler);

module.exports = app;
