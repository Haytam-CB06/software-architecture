import { ErrorRequestHandler } from 'express';
import { ServiceUnavailableError } from '../lib/upstream';

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ServiceUnavailableError) {
    console.warn(err.message);
    res.status(503).json({
      message: 'This part of the shop is not answering right now. Please try again in a moment.',
      service: err.service,
    });
    return;
  }
  if (err?.type === 'entity.parse.failed') {
    res.status(400).json({ message: 'The request body is not valid JSON' });
    return;
  }
  console.error(err);
  res.status(500).json({ message: 'Internal server error' });
};
