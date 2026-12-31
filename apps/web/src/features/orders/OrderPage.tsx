import { Check } from '@phosphor-icons/react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { cancelOrder, confirmPayment, createPaymentIntent, type OrderResponse } from '../../api/orders'
import { NotFound } from '../../components/NotFound'
import { Problem } from '../../components/Problem'
import { ProductPhoto } from '../../components/ProductPhoto'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { useMyOrders } from '../../hooks/useOrders'
import { useAllProducts } from '../../hooks/useProducts'
import './orders.css'

export function OrderPage() {
  const { t, say, lira, dateTime } = useLang()
  const id = Number(useParams().id)
  const { data: orders, error, refetch } = useMyOrders()
  const { data: products } = useAllProducts()
  if (error) return <Status error={error} retry={refetch} />
  if (!orders) return <Status />
  const order = orders.find((candidate) => candidate.id === id)
  if (!order) return <NotFound what="order" />

  const steps: [string, string | null | undefined][] = [
    [t.order.ordered, order.createdAt],
    [t.order.paid, order.paidAt],
    [t.order.shipped, order.shippedAt],
    [t.order.delivered, order.deliveredAt],
  ]
  return (
    <div className="order">
      <Title>{t.common.order(order.id)}</Title>
      <div>
        <p className="hint">{t.common.order(order.id)}</p>
        <h1>{t.order.headings[order.status] ?? order.status}</h1>
      </div>
      {order.status !== 'CANCELLED' && (
        <ol className="order__steps">
          {steps.map(([name, at]) => (
            <li key={name} className={at ? 'is-done' : undefined}>
              <i aria-hidden="true">{at && <Check weight="bold" />}</i>
              <strong>{name}</strong>
              <span>{at ? dateTime(at) : t.order.notYet}</span>
            </li>
          ))}
        </ol>
      )}
      {order.status === 'PENDING' && (
        <div className="panel">
          <Payment order={order} />
          <Cancel order={order} />
        </div>
      )}
      {order.shipmentTrackingId && <p>{t.order.tracking(order.shipmentTrackingId)}</p>}
      <ul className="order__items">
        {order.items.map((item) => {
          const product = products?.find((candidate) => candidate.id === item.productId)
          return (
            <li key={item.id} data-shelf={product?.category}>
              <span className="order__photo">{product && <ProductPhoto product={product} />}</span>
              <span>
                {product ? <Link to={`/product/${product.id}`}>{say(product.name)}</Link> : t.common.noLongerSold(item.productId)}
                <br />
                <span className="hint">
                  {item.quantity} × {lira(item.unitPrice)}
                </span>
              </span>
              <strong>{lira(item.quantity * item.unitPrice)}</strong>
            </li>
          )
        })}
      </ul>
      <dl className="order__totals">
        {Boolean(order.discountAmount) && (
          <div>
            <dt>{t.order.discount(order.couponCode ?? '')}</dt>
            <dd>−{lira(order.discountAmount!)}</dd>
          </div>
        )}
        <div className="order__total">
          <dt>{t.order.total}</dt>
          <dd>{lira(order.totalAmount)}</dd>
        </div>
        {order.shippingAddress && (
          <div>
            <dt>{t.order.goesTo}</dt>
            <dd>
              <bdi>{order.shippingAddress}</bdi>
            </dd>
          </div>
        )}
      </dl>
    </div>
  )
}

/** Two steps, like a real payment provider: start the payment, then confirm it. */
function Payment({ order }: { order: OrderResponse }) {
  const { t, lira } = useLang()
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
    <>
      <button type="button" className="button" disabled={pay.isPending} onClick={() => pay.mutate()}>
        {pay.isPending ? t.order.paying : t.order.pay(lira(order.totalAmount))}
      </button>
      <p className="hint">{t.order.pretend}</p>
      <Problem error={pay.error} />
    </>
  )
}

/** Only before payment. Asks once more, because a cancelled order cannot be opened again. */
function Cancel({ order }: { order: OrderResponse }) {
  const { t } = useLang()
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
        {t.order.cancel}
      </button>
    )
  }
  return (
    <>
      <p>{t.order.cancelAsk}</p>
      <div className="buttons">
        <button type="button" className="button button--quiet" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
          {t.order.cancelYes}
        </button>
        <button type="button" className="link" onClick={() => setAsking(false)}>
          {t.order.keep}
        </button>
      </div>
      <Problem error={cancel.error} />
    </>
  )
}
