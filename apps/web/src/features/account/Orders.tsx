import { Link } from 'react-router'
import { Status } from '../../components/Status'
import { StatusBadge } from '../../components/StatusBadge'
import { Title } from '../../components/Title'
import { useLang } from '../../hooks/useLang'
import { useMyOrders } from '../../hooks/useOrders'

export function Orders() {
  const { t, date, lira, line } = useLang()
  const { data: orders, error, refetch } = useMyOrders()
  if (error) return <Status error={error} retry={refetch} />
  if (!orders) return <Status />
  return (
    <>
      <Title>{t.account.ordersTitle}</Title>
      <h1>{t.account.ordersTitle}</h1>
      {orders.length === 0 ? (
        <div className="empty">
          <p>{t.account.ordersEmpty}</p>
          <Link className="button" to="/shop">
            {t.account.look}
          </Link>
        </div>
      ) : (
        <ul className="rows">
          {orders.map((order) => (
            <li key={order.id}>
              <Link to={`/account/orders/${order.id}`}>
                <span>
                  <strong>{t.common.order(order.id)}</strong>
                  <span className="hint">
                    {line(date(order.createdAt), t.common.things(order.items.reduce((sum, item) => sum + item.quantity, 0)))}
                  </span>
                </span>
                <StatusBadge status={order.status} />
                <strong className="rows__sum">{lira(order.totalAmount)}</strong>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
