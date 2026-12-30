import express, { Express, Request } from 'express';
import http from 'http';
import jwt from 'jsonwebtoken';

export type FakeService = { app: Express; calls: Request[]; stop: () => Promise<void> };

/** A real HTTP server standing in for one of the services. */
export async function startFakeService(port: number, define: (app: Express) => void): Promise<FakeService> {
  const app = express();
  const calls: Request[] = [];
  app.use(express.json());
  app.use((req, _res, next) => {
    calls.push(req);
    next();
  });
  define(app);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(port, '127.0.0.1', resolve));
  return {
    app,
    calls,
    stop: () =>
      new Promise((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
}

export function tokenFor(user: { orderUserId?: number; role?: string }): string {
  const payload = { sub: 'u1', email: 'someone@example.com', role: 'customer', ...user };
  return `Bearer ${jwt.sign(payload, 'test-secret')}`;
}
