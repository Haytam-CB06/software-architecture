const User = require('../models/user.model');

/**
 * The orders service (MySQL) knows a customer by a plain number, not by a
 * MongoDB id. This gives each new account the next free number.
 */
async function nextOrderUserId() {
  const last = await User.findOne().sort({ orderUserId: -1 }).select('orderUserId').lean();
  return (last?.orderUserId ?? 0) + 1;
}

module.exports = { nextOrderUserId };
