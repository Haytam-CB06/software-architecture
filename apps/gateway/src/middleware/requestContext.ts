import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';
import { RequestHandler } from 'express';
import morgan from 'morgan';

const storage = new AsyncLocalStorage<{ requestId: string }>();

export const currentRequestId = (): string | undefined => storage.getStore()?.requestId;

/** Gives every request an id that travels to all services, so logs can be matched up. */
export const requestContext: RequestHandler = (req, res, next) => {
  const requestId = req.header('x-request-id')?.trim().slice(0, 128) || randomUUID();
  req.headers['x-request-id'] = requestId;
  res.setHeader('X-Request-Id', requestId);
  storage.run({ requestId }, next);
};

export const requestLog = morgan((tokens, req, res) =>
  JSON.stringify({
    service: 'gateway',
    requestId: req.headers['x-request-id'],
    method: tokens.method(req, res),
    url: tokens.url(req, res),
    status: Number(tokens.status(req, res)),
    responseTimeMs: Number(tokens['response-time'](req, res)),
  })
);
