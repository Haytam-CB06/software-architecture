import { Router } from 'express';
import { forward } from '../lib/proxy';
import { requireAdmin, requireAuth } from '../middleware/auth';

// "force" skips the author check on reviews. Only the admin route below may send it,
// so a value from the browser is always removed here.
const toCatalog = forward({ service: 'catalog', params: { force: undefined } });
const adminOnly = [requireAuth, requireAdmin];

export const catalogRouter = Router();

// Fixed paths come before /:id, otherwise "/categories" would be read as an id.
catalogRouter.get('/', toCatalog);
catalogRouter.get('/categories', toCatalog);
catalogRouter.get('/recommendations', toCatalog);
catalogRouter.get('/reviews', adminOnly, toCatalog);
catalogRouter.delete(
  '/reviews/:reviewId',
  adminOnly,
  forward({
    service: 'catalog',
    audit: (req) => ({ action: 'admin.review.delete', target: `review:${req.params.reviewId}` }),
  })
);

catalogRouter.get('/:id', toCatalog);
catalogRouter.post(
  '/',
  adminOnly,
  forward({
    service: 'catalog',
    path: '/api/products',
    audit: (req, response) => ({
      action: 'admin.product.create',
      target: `product:${response.data?.id ?? 'new'}`,
      details: { name: req.body?.name, category: req.body?.category },
    }),
  })
);
catalogRouter.put(
  '/:id',
  adminOnly,
  forward({
    service: 'catalog',
    audit: (req) => ({
      action: 'admin.product.update',
      target: `product:${req.params.id}`,
      details: { fields: Object.keys(req.body || {}) },
    }),
  })
);
catalogRouter.delete(
  '/:id',
  adminOnly,
  forward({
    service: 'catalog',
    audit: (req) => ({ action: 'admin.product.delete', target: `product:${req.params.id}` }),
  })
);

catalogRouter.get('/:id/reviews', toCatalog);
catalogRouter.get('/:id/reviews/meta', toCatalog);
catalogRouter.post('/:id/reviews', toCatalog);
catalogRouter.put('/:id/reviews/:reviewId', toCatalog);
catalogRouter.delete('/:id/reviews/:reviewId', toCatalog);
catalogRouter.post('/:id/reviews/:reviewId/helpful', toCatalog);

catalogRouter.put(
  '/:id/reviews/:reviewId/admin',
  adminOnly,
  forward({
    service: 'catalog',
    path: (req) => `/api/products/${req.params.id}/reviews/${req.params.reviewId}`,
    params: { force: true },
    audit: (req) => ({
      action: 'admin.review.update',
      target: `review:${req.params.reviewId}`,
      details: { product_id: req.params.id, rating: req.body?.rating },
    }),
  })
);
