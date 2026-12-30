import type { OrderResponse } from '../api/orders'

/** What each status of the orders service is called on the website. */
export const STATUS_NAMES: Record<string, string> = {
  PENDING: 'Waiting for payment',
  PAID: 'Paid',
  SHIPPED: 'On the way',
  COMPLETED: 'Delivered',
  CANCELLED: 'Cancelled',
}

export const statusName = (status: string) => STATUS_NAMES[status] ?? status

export interface OrderNews {
  id: string
  orderId: number
  at: string
  text: string
}

/** Everything that happened to a customer's orders, newest first. */
export function orderNews(orders: OrderResponse[]): OrderNews[] {
  return orders
    .flatMap((order) => {
      const steps: [string, string | null | undefined, string][] = [
        ['placed', order.createdAt, 'We received your order.'],
        ['paid', order.paidAt, 'Your payment went through.'],
        ['shipped', order.shippedAt, `Your order is on the way. Tracking number: ${order.shipmentTrackingId ?? 'not known yet'}.`],
        ['delivered', order.deliveredAt, 'Your order was delivered.'],
      ]
      return steps.flatMap(([step, at, text]) => (at ? [{ id: `${order.id}-${step}`, orderId: order.id, at, text }] : []))
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}
