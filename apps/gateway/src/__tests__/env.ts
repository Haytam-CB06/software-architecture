// Short limits, so tests about slow or broken services stay fast.
process.env.JWT_SECRET = 'test-secret';
process.env.REQUEST_TIMEOUT_MS = '150';
process.env.HEALTH_TIMEOUT_MS = '150';
process.env.BREAKER_FAILURES = '3';
process.env.ACCOUNTS_URL = 'http://127.0.0.1:47001';
process.env.INSIGHTS_URL = 'http://127.0.0.1:47002';
process.env.CATALOG_URL = 'http://127.0.0.1:47003';
process.env.ORDERS_URL = 'http://127.0.0.1:47004';
