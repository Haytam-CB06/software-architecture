import { useQuery } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { adminListUsers, adminUpdateShipment } from '../../api/admin'
import { cancelOrder, getAllOrders, type OrderResponse } from '../../api/orders'
import { Problem } from '../../components/Problem'
import { Status } from '../../components/Status'
import { StatusBadge } from '../../components/StatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { useAllProducts } from '../../hooks/useProducts'
import { ConfirmButton, pageParams, Pages, Table, useAction } from './parts'

export function AdminOrders() {
  const { t, sayShort, lira, dateTime, line } = useLang()
  const { token } = useAuth()
  const [page, setPage] = useState(1)
  const { data: products } = useAllProducts()
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-orders', page],
    queryFn: () => getAllOrders(token, pageParams(page)),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  // The orders service knows only customer numbers. The names come from accounts.
  const { data: customers } = useQuery({
    queryKey: ['admin-users', 'names'],
    queryFn: () => adminListUsers(token, { limit: 200 }),
  })
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />
  const nameOf = (id: number) => {
    const product = products?.find((candidate) => candidate.id === id)
    return product ? sayShort(product.name) : t.common.noLongerSold(id)
  }
  const customerOf = (id: number) => customers?.items.find((user) => user.orderUserId === id)?.name ?? t.admin.customerNo(id)

  return (
    <>
      <Table columns={[t.admin.order, t.admin.when, t.admin.customer, t.admin.what, t.admin.total, t.admin.status, t.admin.nextStep]}>
        {data.items.map((order) => (
          <tr key={order.id}>
            <td>{order.id}</td>
            <td>{dateTime(order.createdAt)}</td>
            <td>
              <bdi>{customerOf(order.userId)}</bdi>
            </td>
            <td className="wide">
              {line(...order.items.map((item) => `${item.quantity} × ${nameOf(item.productId)}`))}
              {order.shippingAddress && <small><bdi>{order.shippingAddress}</bdi></small>}
            </td>
            <td>{lira(order.totalAmount)}</td>
            <td>
              <StatusBadge status={order.status} />
            </td>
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
  const { t } = useLang()
  const { token } = useAuth()
  const [tracking, setTracking] = useState('')
  const move = useAction(
    (status: 'SHIPPED' | 'DELIVERED') =>
      adminUpdateShipment(order.id, { trackingId: order.shipmentTrackingId ?? tracking, status }, token),
    ['admin-orders', 'orders'],
  )

  const cancel = useAction(() => cancelOrder(order.id, token), ['admin-orders', 'orders', 'products'])

  if (order.status === 'CANCELLED') return t.admin.none
  if (order.status === 'PENDING') {
    return (
      <>
        {t.admin.hasToPay}
        <br />
        <ConfirmButton
          label={t.admin.cancelOrder}
          name={`${t.admin.cancelOrder} ${order.id}`}
          disabled={cancel.isPending}
          onYes={() => cancel.mutate(undefined)}
        />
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
          placeholder={t.admin.tracking}
          aria-label={t.admin.trackingFor(order.id)}
          value={tracking}
          onChange={(event) => setTracking(event.target.value)}
        />
        <button type="submit" className="button" disabled={move.isPending}>
          {t.admin.send}
        </button>
        <Problem error={move.error} />
      </form>
    )
  }
  if (order.status === 'SHIPPED') {
    return (
      <>
        <button type="button" className="button" disabled={move.isPending} onClick={() => move.mutate('DELIVERED')}>
          {t.admin.markDelivered}
        </button>
        <Problem error={move.error} />
      </>
    )
  }
  return t.admin.done
}
