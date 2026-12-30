const mongoose = require('mongoose');

const TIMEOUT_MS = 2000;

/** Fails after 2 seconds instead of 30, so a dead database gives a fast, clear answer. */
function connect(uri) {
  return mongoose.connect(uri, {
    serverSelectionTimeoutMS: TIMEOUT_MS,
    connectTimeoutMS: TIMEOUT_MS,
    socketTimeoutMS: 10000,
    bufferCommands: false,
  });
}

/** Really asks MongoDB, rather than only reporting that this program runs. */
async function isDatabaseUp() {
  if (mongoose.connection.readyState !== 1) return false;
  const timeout = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('ping timed out')), 1500).unref();
  });
  try {
    await Promise.race([mongoose.connection.db.admin().ping(), timeout]);
    return true;
  } catch {
    return false;
  }
}

/** True for "MongoDB cannot be reached", false for ordinary bugs. */
function isDatabaseDown(err) {
  return (
    /^Mongo(Network|ServerSelection|NotConnected|PoolCleared|TopologyClosed)/.test(err?.name || '') ||
    /before initial connection is complete|not connected/i.test(err?.message || '')
  );
}

module.exports = { connect, isDatabaseUp, isDatabaseDown };
