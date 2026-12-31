import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { adminUpdateShipment } from '../../api/admin'
import { cancelOrder, getAllOrders, type OrderResponse } from '../../api/orders'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useAllProducts } from '../../hooks/useProducts'
import { dateTime, lira, shortName } from '../../lib/format'
import { statusName } from '../../lib/orderStatus'
import { pageParams, Pages, Problem, Table, useAction } from './parts'

export function AdminOrders() {
  const { token } = useAuth()
  const [page, setPage] = useState(1)
  const { data: products } = useAllProducts()
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-orders', page],
    queryFn: () => getAllOrders(token, pageParams(page)),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />
  const nameOf = (id: number) => shortName(products?.find((product) => product.id === id)?.name ?? `Product ${id}`)

  return (
    <>
      <Table columns={['Order', 'When', 'Customer', 'What', 'Total', 'Status', 'Next step']}>
        {data.items.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{dateTime(order.createdAt)}</td>
            <td>No. {order.userId}</td>
            <td className="wide">
              {order.items.map((item) => `${item.quantity} × ${nameOf(item.productId)}`).join(', ')}
              {order.shippingAddress && <small>{order.shippingAddress}</small>}
            </td>
            <td>{lira(order.totalAmount)}</td>
            <td>{statusName(order.status)}</td>
            <td>
              <NextStep order={order} />
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}

/** Only the step that makes sense now: send a paid order, then mark it as delivered. */
function NextStep({ order }: { order: OrderResponse }) {
  const { token } = useAuth()
  const [tracking, setTracking] = useState('')
  const move = useAction(
    (status: 'SHIPPED' | 'DELIVERED') =>
      adminUpdateShipment(order.id, { trackingId: order.shipmentTrackingId ?? tracking, status }, token),
    ['admin-orders', 'orders'],
  )

  const cancel = useAction(() => cancelOrder(order.id, token), ['admin-orders', 'orders', 'products'])

  if (order.status === 'CANCELLED') return 'None'
  if (order.status === 'PENDING') {
    return (
      <>
        Customer has to pay{' '}
        <button type="button" className="link" disabled={cancel.isPending} onClick={() => cancel.mutate(undefined)}>
          Cancel order {order.id}
        </button>
        <Problem error={cancel.error} />
      </>
    )
  }
  if (order.status === 'PAID') {
    return (
      <form
        className="inline"
        onSubmit={(event: FormEvent) => {
          event.preventDefault()
          move.mutate('SHIPPED')
        }}
      >
        <input
          required
          minLength={3}
          maxLength={80}
          placeholder="Tracking number"
          aria-label={`Tracking number for order ${order.id}`}
          value={tracking}
          onChange={(event) => setTracking(event.target.value)}
        />
        <button type="submit" className="button button--quiet" disabled={move.isPending}>
          Send
        </button>
        <Problem error={move.error} />
      </form>
    )
  }
  if (order.status === 'SHIPPED') {
    return (
      <>
        <button type="button" className="button button--quiet" disabled={move.isPending} onClick={() => move.mutate('DELIVERED')}>
          Mark as delivered
        </button>
        <Problem error={move.error} />
      </>
    )
  }
  return 'Done'
}
