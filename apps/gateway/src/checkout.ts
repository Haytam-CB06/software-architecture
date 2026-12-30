import { NextFunction, Response } from 'express';
import { config } from './config';
import { sendUpstream } from './lib/proxy';
import { callService } from './lib/upstream';
import { AuthRequest } from './middleware/auth';

type BasketLine = { productId: number; quantity: number };
type PricedLine = BasketLine & { unitPrice: number; category: string | null };

const RELEASE_ATTEMPTS = 3;

/** Keeps only valid lines and adds up repeated products. */
export function readBasket(body: any): BasketLine[] {
  const merged = new Map<number, number>();
  for (const item of Array.isArray(body?.items) ? body.items : []) {
    const productId = Number(item?.productId);
    const quantity = Number(item?.quantity);
    if (!Number.isInteger(productId) || productId <= 0) continue;
    if (!Number.isInteger(quantity) || quantity <= 0) continue;
    merged.set(productId, (merged.get(productId) || 0) + quantity);
  }
  return [...merged].map(([productId, quantity]) => ({ productId, quantity }));
}

/** Puts reserved stock back. Tries a few times, then leaves a clear line in the log. */
async function releaseStock(items: BasketLine[]): Promise<void> {
  let lastProblem = '';
  for (let attempt = 1; attempt <= RELEASE_ATTEMPTS; attempt += 1) {
    try {
      const response = await callService('catalog', {
        method: 'post',
        url: '/api/products/release',
        data: { items },
      });
      if (response.status < 400) return;
      lastProblem = `status ${response.status}`;
    } catch (error: any) {
      lastProblem = error.message;
    }
  }
  console.error(JSON.stringify({ alert: 'STOCK_NOT_RELEASED', items, lastProblem }));
}

/**
 * Places an order in two steps that belong to two services:
 *   1. catalog reserves the stock and answers with its own prices
 *   2. orders saves the order
 * If step 2 fails, the stock from step 1 is released again.
 *
 * The buyer comes from the login token and the prices from catalog. Whatever
 * the browser sends for those is ignored.
 */
export async function placeOrder(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  const items = readBasket(req.body);
  if (items.length === 0) {
    res.status(400).json({ message: 'Order items are required' });
    return;
  }
  const userId = req.user?.orderUserId;
  if (userId == null) {
    res.status(400).json({ message: 'This account cannot place orders. Sign in again.' });
    return;
  }

  try {
    const reservation = await callService('catalog', {
      method: 'post',
      url: '/api/products/reserve',
      data: { items },
    });
    if (reservation.status >= 400) {
      sendUpstream(res, reservation);
      return;
    }
    const priced = reservation.data.items as PricedLine[];

    try {
      const order = await callService('orders', {
        method: 'post',
        url: '/api/orders',
        timeout: config.orderTimeoutMs,
        data: {
          userId,
          items: priced,
          couponCode: req.body.couponCode ?? null,
          shippingAddress: req.body.shippingAddress ?? null,
        },
      });
      if (order.status >= 400) await releaseStock(items);
      sendUpstream(res, order);
    } catch (error) {
      await releaseStock(items);
      throw error;
    }
  } catch (error) {
    next(error);
  }
}
