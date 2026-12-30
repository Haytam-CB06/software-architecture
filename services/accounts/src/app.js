const express = require('express');
const requestLog = require('./lib/requestLog');
const errorHandler = require('./lib/errors');
const { isDatabaseUp } = require('./lib/database');
const { router: session } = require('./routes/session');

const app = express();
app.use(requestLog);
app.use(express.json());

app.get('/health', async (req, res) => {
  const up = await isDatabaseUp();
  res.status(up ? 200 : 503).json({
    status: up ? 'ok' : 'down',
    service: 'accounts',
    database: up ? 'up' : 'down',
  });
});

app.use('/api/auth', session);
app.use('/api/auth', require('./routes/profile'));
app.use('/api/auth/admin', require('./routes/admin'));
app.use(errorHandler);

module.exports = app;
