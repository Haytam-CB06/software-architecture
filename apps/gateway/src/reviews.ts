import { NextFunction, Response } from 'express';
import { findActiveAccount } from './lib/account';
import { sendUpstream } from './lib/proxy';
import { callService } from './lib/upstream';
import { AuthRequest } from './middleware/auth';

/** Did this customer pay for this product? When orders is down we do not know, so the answer is no. */
async function hasBought(req: AuthRequest, productId: number): Promise<boolean> {
  if (req.user?.orderUserId == null) return false;
  try {
    const mine = await callService('orders', { url: `/api/orders/user/${req.user.orderUserId}` });
    if (!Array.isArray(mine.data)) return false;
    return mine.data.some(
      (order) => order.paidAt && order.items.some((item: { productId: number }) => item.productId === productId)
    );
  } catch {
    return false;
  }
}

/**
 * Saves a review. The name comes from accounts and "bought it here" from orders.
 * Whatever the browser sends for those is ignored.
 */
export async function writeReview(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const productId = Number(req.params.id);
    const [account, bought] = await Promise.all([findActiveAccount(req), hasBought(req, productId)]);
    if (!account) {
      res.status(403).json({ message: 'This account is switched off' });
      return;
    }
    sendUpstream(
      res,
      await callService('catalog', {
        method: 'post',
        url: `/api/products/${encodeURIComponent(String(req.params.id))}/reviews`,
        data: {
          author_name: account.name,
          rating: req.body?.rating,
          comment: req.body?.comment ?? null,
          verified_purchase: bought,
        },
      })
    );
  } catch (error) {
    next(error);
  }
}
