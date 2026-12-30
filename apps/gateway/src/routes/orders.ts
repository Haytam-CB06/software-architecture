import { NextFunction, Response, Router } from 'express';
import { placeOrder } from '../checkout';
import { forward, sendUpstream } from '../lib/proxy';
import { callService } from '../lib/upstream';
import { AuthRequest, requireAdmin, requireAuth } from '../middleware/auth';

const toOrders = forward({ service: 'orders' });
const adminOnly = [requireAuth, requireAdmin];

/** Customers may only touch their own orders. Admins may touch all of them. */
async function requireOwnOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  if (req.user?.role === 'admin') return next();
  try {
    const found = await callService('orders', { url: `/api/orders/${encodeURIComponent(String(req.params.id))}` });
    if (found.status !== 200) return sendUpstream(res, found);
    const mine = req.user?.orderUserId != null && found.data?.userId === req.user.orderUserId;
    if (!mine) {
      res.status(403).json({ message: 'Access denied' });
      return;
    }
    next();
  } catch (error) {
    next(error);
  }
}

function requireSameUser(req: AuthRequest, res: Response, next: NextFunction): void {
  const isMe = req.user?.orderUserId != null && req.user.orderUserId === Number(req.params.userId);
  if (req.user?.role === 'admin' || isMe) return next();
  res.status(403).json({ message: 'Access denied' });
}

export const ordersRouter = Router();

ordersRouter.get('/', adminOnly, toOrders);
ordersRouter.post('/', requireAuth, placeOrder);

ordersRouter.get('/promotions', adminOnly, toOrders);
ordersRouter.post(
  '/promotions',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req) => ({
      action: 'admin.promotion.upsert',
      target: `promotion:${req.body?.code ?? 'unknown'}`,
      details: {
        percentOff: req.body?.percentOff,
        categoryScope: req.body?.categoryScope ?? null,
        maxUses: req.body?.maxUses ?? null,
      },
    }),
  })
);
ordersRouter.patch(
  '/promotions/:code',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req) => ({
      action: 'admin.promotion.update',
      target: `promotion:${req.params.code}`,
      details: { fields: Object.keys(req.body || {}) },
    }),
  })
);
ordersRouter.patch(
  '/promotions/:code/toggle',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req, response) => ({
      action: 'admin.promotion.toggle',
      target: `promotion:${req.params.code}`,
      details: { active: response.data?.active },
    }),
  })
);
ordersRouter.delete(
  '/promotions/:code',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req) => ({ action: 'admin.promotion.delete', target: `promotion:${req.params.code}` }),
  })
);

ordersRouter.get('/user/:userId', requireAuth, requireSameUser, toOrders);

ordersRouter.get('/:id', requireAuth, requireOwnOrder, toOrders);
ordersRouter.post('/:id/payment-intent', requireAuth, requireOwnOrder, toOrders);
ordersRouter.post('/:id/payment-webhook', requireAuth, requireOwnOrder, toOrders);
ordersRouter.patch(
  '/:id',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req) => ({
      action: 'admin.order.update',
      target: `order:${req.params.id}`,
      details: { status: req.body?.status },
    }),
  })
);
ordersRouter.post(
  '/:id/shipment',
  adminOnly,
  forward({
    service: 'orders',
    audit: (req) => ({
      action: 'admin.order.shipment',
      target: `order:${req.params.id}`,
      details: { status: req.body?.status, trackingId: req.body?.trackingId },
    }),
  })
);
