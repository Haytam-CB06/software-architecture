import { Router } from 'express';
import { ServiceName, serviceUrls } from '../config';
import { breakers, isHealthy } from '../lib/upstream';
import { requireAdmin, requireAuth } from '../middleware/auth';

export const opsRouter = Router();

/** The "Monitor" tactic: asks every service whether it and its database work. */
opsRouter.get('/overview', requireAuth, requireAdmin, async (_req, res) => {
  const names = Object.keys(serviceUrls) as ServiceName[];
  const healthy = await Promise.all(names.map(isHealthy));
  res.json({
    gateway: 'up',
    services: Object.fromEntries(names.map((name, i) => [name, healthy[i] ? 'up' : 'down'])),
    circuits: Object.fromEntries(names.map((name) => [name, breakers[name].state])),
    generatedAt: new Date().toISOString(),
  });
});
