import dotenv from 'dotenv';

dotenv.config();

export type ServiceName = 'accounts' | 'catalog' | 'orders' | 'insights';

export const serviceUrls: Record<ServiceName, string> = {
  accounts: process.env.ACCOUNTS_URL || 'http://localhost:4001',
  catalog: process.env.CATALOG_URL || 'http://localhost:5001',
  orders: process.env.ORDERS_URL || 'http://localhost:8080',
  insights: process.env.INSIGHTS_URL || 'http://localhost:4002',
};

export const config = {
  port: Number(process.env.PORT) || 4000,
  /** How long the gateway waits for a service before giving up. */
  requestTimeoutMs: Number(process.env.REQUEST_TIMEOUT_MS) || 5000,
  /** Saving an order gets longer: giving up too early could hide an order that was saved after all. */
  orderTimeoutMs: Number(process.env.ORDER_TIMEOUT_MS) || Number(process.env.REQUEST_TIMEOUT_MS) || 20000,
  healthTimeoutMs: Number(process.env.HEALTH_TIMEOUT_MS) || 2000,
  /** Failures in a row before the circuit opens, and how long it stays open. */
  breakerFailures: Number(process.env.BREAKER_FAILURES) || 5,
  breakerOpenMs: Number(process.env.BREAKER_OPEN_MS) || 10000,
  rateLimitPerMinute: Number(process.env.RATE_LIMIT_PER_MINUTE) || 300,
};
