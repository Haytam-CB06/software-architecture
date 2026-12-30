const TIMEOUT_MS = 1500;

/**
 * Insights only knows customer numbers. Names belong to accounts, so it asks.
 * If accounts does not answer, the charts still work and show the numbers.
 */
async function fetchCustomerNames(ids, authorization) {
  if (ids.length === 0) return new Map();
  const base = process.env.ACCOUNTS_URL || 'http://localhost:4001';
  try {
    const response = await fetch(`${base}/api/auth/admin/users/names?ids=${ids.join(',')}`, {
      headers: { Authorization: authorization },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`status ${response.status}`);
    const users = await response.json();
    return new Map(users.map((user) => [user.orderUserId, user]));
  } catch (err) {
    console.warn(`customer names unavailable, showing numbers instead: ${err.message}`);
    return new Map();
  }
}

module.exports = { fetchCustomerNames };
