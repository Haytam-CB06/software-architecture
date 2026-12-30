const crypto = require('crypto');

/** Keeps the request id sent by the gateway and writes one JSON line per request. */
module.exports = function requestLog(req, res, next) {
  req.requestId = req.header('x-request-id')?.trim().slice(0, 128) || crypto.randomUUID();
  res.setHeader('X-Request-Id', req.requestId);
  const startedAt = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    console.log(
      JSON.stringify({
        service: 'insights',
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
        status: res.statusCode,
        durationMs: Date.now() - startedAt,
      })
    );
  });
  next();
};
