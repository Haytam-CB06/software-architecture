import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { errorText } from '../../api/client'
import { cancelOrder, confirmPayment, createPaymentIntent, type OrderResponse } from '../../api/orders'
import { NotFound } from '../../components/NotFound'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useMyOrders } from '../../hooks/useOrders'
import { useAllProducts } from '../../hooks/useProducts'
import { dateTime, lira } from '../../lib/format'
import { statusName } from '../../lib/orderStatus'
import './orders.css'

const HEADINGS: Record<string, string> = {
  PENDING: 'Almost done. Pay, and we send it.',
  PAID: 'Paid. We are packing it.',
  SHIPPED: 'It is on the way.',
  COMPLETED: 'Delivered.',
  CANCELLED: 'This order was cancelled.',
}

export function OrderPage() {
  const id = Number(useParams().id)
  const { data: orders, error, refetch } = useMyOrders()
  const { data: products } = useAllProducts()
  if (error) return <Status error={error} retry={refetch} />
  if (!orders) return <Status />
  const order = orders.find((candidate) => candidate.id === id)
  if (!order) return <NotFound what="order" />

  const steps: [string, string | null | undefined][] = [
    ['Ordered', order.createdAt],
    ['Paid', order.paidAt],
    ['On the way', order.shippedAt],
    ['Delivered', order.deliveredAt],
  ]
  return (
    <div className="order">
      <Title>{`Order ${order.id}`}</Title>
      <p>Order {order.id}</p>
      <h2>{HEADINGS[order.status] ?? statusName(order.status)}</h2>
      {order.status !== 'CANCELLED' && (
        <ol className="order__steps">
          {steps.map(([name, at]) => (
            <li key={name} className={at ? 'is-done' : undefined}>
              <strong>{name}</strong>
              <span>{at ? dateTime(at) : 'Not yet'}</span>
            </li>
          ))}
        </ol>
      )}
      {order.status === 'PENDING' && (
        <>
          <Payment order={order} />
          <Cancel order={order} />
        </>
      )}
      {order.shipmentTrackingId && <p>Tracking number: {order.shipmentTrackingId}</p>}
      <ul className="order__items">
        {order.items.map((item) => {
          const product = products?.find((candidate) => candidate.id === item.productId)
          return (
            <li key={item.id}>
              <span className="order__photo">{product && <ProductPhoto product={product} />}</span>
              <span>
                {product ? <Link to={`/product/${product.id}`}>{product.name}</Link> : `Product ${item.productId}, no longer sold`}
                <br />
                {item.quantity} × {lira(item.unitPrice)}
              </span>
              <strong>{lira(item.quantity * item.unitPrice)}</strong>
            </li>
          )
        })}
      </ul>
      <dl className="order__totals">
        {Boolean(order.discountAmount) && (
          <div>
            <dt>Discount with {order.couponCode}</dt>
            <dd>−{lira(order.discountAmount!)}</dd>
          </div>
        )}
        <div>
          <dt>Total</dt>
          <dd>{lira(order.totalAmount)}</dd>
        </div>
        {order.shippingAddress && (
          <div>
            <dt>Goes to</dt>
            <dd>{order.shippingAddress}</dd>
          </div>
        )}
      </dl>
    </div>
  )
}

/** Two steps, like a real payment provider: start the payment, then confirm it. */
function Payment({ order }: { order: OrderResponse }) {
  const { token } = useAuth()
  const queries = useQueryClient()
  const pay = useMutation({
    mutationFn: async () => {
      const { paymentReference } = await createPaymentIntent(order.id, token)
      return confirmPayment(order.id, paymentReference, token)
    },
    onSuccess: () => queries.invalidateQueries({ queryKey: ['orders'] }),
  })
  return (
    <div className="order__pay">
      <button type="button" className="button" disabled={pay.isPending} onClick={() => pay.mutate()}>
        {pay.isPending ? 'Paying…' : `Pay ${lira(order.totalAmount)}`}
      </button>
      <p className="hint">This is a student project. No card is asked and no money moves.</p>
      {pay.error && (
        <p className="problem" role="alert">
          {errorText(pay.error)}
        </p>
      )}
    </div>
  )
}

/** Only before payment. Asks once more, because a cancelled order cannot be opened again. */
function Cancel({ order }: { order: OrderResponse }) {
  const { token } = useAuth()
  const queries = useQueryClient()
  const [asking, setAsking] = useState(false)
  const cancel = useMutation({
    mutationFn: () => cancelOrder(order.id, token),
    onSuccess: () => queries.invalidateQueries(), // the order and the stock of its products
  })
  if (!asking) {
    return (
      <button type="button" className="link" onClick={() => setAsking(true)}>
        Cancel this order
      </button>
    )
  }
  return (
    <div className="order__cancel">
      <p>Cancel the whole order? You cannot take this back.</p>
      <button type="button" className="button button--quiet" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
        {cancel.isPending ? 'Cancelling…' : 'Yes, cancel it'}
      </button>
      <button type="button" className="link" onClick={() => setAsking(false)}>
        Keep it
      </button>
      {cancel.error && (
        <p className="problem" role="alert">
          {errorText(cancel.error)}
        </p>
      )}
    </div>
  )
}
