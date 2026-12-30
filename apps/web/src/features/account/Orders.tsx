import { Link } from 'react-router'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useMyOrders } from '../../hooks/useOrders'
import { date, lira, things } from '../../lib/format'
import { statusName } from '../../lib/orderStatus'

export function Orders() {
  const { data: orders, error, refetch } = useMyOrders()
  if (error) return <Status error={error} retry={refetch} />
  if (!orders) return <Status />
  return (
    <>
      <Title>Your orders</Title>
      <h1>Your orders</h1>
      {orders.length === 0 ? (
        <p>
          Nothing yet. <Link to="/">Start with the move-in list.</Link>
        </p>
      ) : (
        <ul className="rows">
          {orders.map((order) => (
            <li key={order.id}>
              <Link to={`/account/orders/${order.id}`}>
                <strong>Order {order.id}</strong>
                <span>{date(order.createdAt)}</span>
                <span>{things(order.items.reduce((sum, item) => sum + item.quantity, 0))}</span>
                <span className={order.status === 'PENDING' ? 'problem' : undefined}>{statusName(order.status)}</span>
                <strong>{lira(order.totalAmount)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
