import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import { config } from './config';
import { errorHandler } from './middleware/errors';
import { requestContext, requestLog } from './middleware/requestContext';
import { accountsRouter } from './routes/accounts';
import { catalogRouter } from './routes/catalog';
import { opsRouter } from './routes/ops';
import { ordersRouter } from './routes/orders';

export const app = express();

// In Docker the website's nginx sits in front, so the visitor's address is in X-Forwarded-For.
if (process.env.TRUST_PROXY) app.set('trust proxy', Number(process.env.TRUST_PROXY));

app.use(requestContext);
if (process.env.NODE_ENV !== 'test') app.use(requestLog);

// Answered before the rate limit, so Docker's health checks never use it up.
app.get('/health', (_req, res) => {
  res.json({ status: 'ok', service: 'gateway' });
});

app.use(
  rateLimit({
    windowMs: 60 * 1000,
    limit: config.rateLimitPerMinute,
    message: { message: 'Too many requests, please try again later.' },
  })
);
app.use(cors({ exposedHeaders: ['X-Total-Count', 'X-Request-Id'] }));
app.use(express.json());

app.use('/api/auth', accountsRouter);
app.use('/api/products', catalogRouter);
app.use('/api/orders', ordersRouter);
app.use('/api/admin/ops', opsRouter);

app.use((_req, res) => {
  res.status(404).json({ message: 'Not found' });
});
app.use(errorHandler);
