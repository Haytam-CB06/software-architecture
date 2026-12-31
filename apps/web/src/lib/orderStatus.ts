import type { OrderResponse } from '../api/orders'

export interface OrderNews {
  id: string
  orderId: number
  at: string
  step: 'placed' | 'paid' | 'shipped' | 'delivered'
  trackingId?: string | null
}

/** Everything that happened to a customer's orders, newest first. */
export function orderNews(orders: OrderResponse[]): OrderNews[] {
  return orders
    .flatMap((order) => {
      const steps: [OrderNews['step'], string | null | undefined][] = [
        ['placed', order.createdAt],
        ['paid', order.paidAt],
        ['shipped', order.shippedAt],
        ['delivered', order.deliveredAt],
      ]
      return steps.flatMap(([step, at]) =>
        at
          ? [{ id: `${order.id}-${step}`, orderId: order.id, at, step, trackingId: step === 'shipped' ? order.shipmentTrackingId : null }]
          : [],
      )
    })
    .sort((a, b) => b.at.localeCompare(a.at))
}
