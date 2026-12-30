const { isDatabaseDown } = require('./database');

/** Last stop for every error thrown in a route. 503 tells the gateway "try later". */
// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'The request body is not valid JSON' });
  }
  if (isDatabaseDown(err)) {
    console.error(`database unavailable: ${err.message}`);
    return res.status(503).json({ message: 'The database is not answering. Please try again.' });
  }
  if (err.name === 'CastError') return res.status(400).json({ message: 'Invalid id' });
  console.error(`Error in ${req.method} ${req.originalUrl}`, err);
  return res.status(500).json({ message: 'Internal server error' });
};
