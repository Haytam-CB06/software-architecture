import { Router } from 'express';
import { forward } from '../lib/proxy';
import { requireAdmin, requireAuth } from '../middleware/auth';

const toAccounts = forward({ service: 'accounts' });

export const accountsRouter = Router();

accountsRouter.post('/register', toAccounts);
accountsRouter.post('/login', toAccounts);
accountsRouter.get('/me', requireAuth, toAccounts);
accountsRouter.patch('/me', requireAuth, toAccounts);

accountsRouter.get('/wishlist', requireAuth, toAccounts);
accountsRouter.post('/wishlist/:productId', requireAuth, toAccounts);
accountsRouter.delete('/wishlist/:productId', requireAuth, toAccounts);

accountsRouter.get('/admin/users', requireAuth, requireAdmin, toAccounts);
accountsRouter.patch(
  '/admin/users/:id',
  requireAuth,
  requireAdmin,
  forward({
    service: 'accounts',
    audit: (req) => ({
      action: 'admin.user.update',
      target: `user:${req.params.id}`,
      details: { updates: req.body },
    }),
  })
);
accountsRouter.delete(
  '/admin/users/:id',
  requireAuth,
  requireAdmin,
  forward({
    service: 'accounts',
    audit: (req) => ({ action: 'admin.user.delete', target: `user:${req.params.id}` }),
  })
);

// The website still asks for these under /api/auth, but insights owns the data.
accountsRouter.get(
  '/admin/analytics/orders',
  requireAuth,
  requireAdmin,
  forward({ service: 'insights', path: '/api/insights/orders' })
);
accountsRouter.get(
  '/admin/audit-logs',
  requireAuth,
  requireAdmin,
  forward({ service: 'insights', path: '/api/insights/audit-logs' })
);
