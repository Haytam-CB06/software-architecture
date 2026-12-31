import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { adminOrderAnalytics } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { DailyChart } from './DailyChart'
import { Table } from './parts'

export function Overview() {
  const { t, lira, dateTime } = useLang()
  const { token } = useAuth()
  const [days, setDays] = useState(30)
  const { data, error, refetch } = useQuery({
    queryKey: ['analytics', days],
    queryFn: () => adminOrderAnalytics(token, { days }),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />
  const { summary } = data

  return (
    <>
      <dl className="figures">
        <div>
          <dt>{t.admin.sold}</dt>
          <dd>{lira(summary.totalRevenue)}</dd>
        </div>
        <div>
          <dt>{t.admin.paidOrders}</dt>
          <dd>{summary.totalOrders}</dd>
        </div>
        <div>
          <dt>{t.admin.buyers}</dt>
          <dd>{summary.uniqueUsers}</dd>
        </div>
      </dl>

      <section>
        <div className="admin__row">
          <h2>{t.admin.perDay}</h2>
          <label>
            {t.admin.show}{' '}
            <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              <option value={7}>{t.admin.lastDays(7)}</option>
              <option value={30}>{t.admin.lastDays(30)}</option>
              <option value={90}>{t.admin.lastDays(90)}</option>
            </select>
          </label>
        </div>
        <DailyChart daily={data.daily} days={days} />
      </section>

      <div className="admin__two">
        <section>
          <h2>{t.admin.best}</h2>
          <Table columns={[t.admin.customer, t.admin.orders, t.admin.total]}>
            {data.topUsers.map((user) => (
              <tr key={user.orderUserId}>
                <td>
                  <bdi>{user.name ?? t.admin.customerNo(user.orderUserId)}</bdi>
                </td>
                <td>{user.orders}</td>
                <td>{lira(user.revenue)}</td>
              </tr>
            ))}
          </Table>
        </section>
        <section>
          <h2>{t.admin.newest}</h2>
          <Table columns={[t.admin.order, t.admin.when, t.admin.total]}>
            {data.recent.slice(0, 5).map((order) => (
              <tr key={order.orderId}>
                <td>
                  <Link to="/admin/orders">{order.orderId}</Link>
                </td>
                <td>{dateTime(order.occurredAt)}</td>
                <td>{lira(order.totalAmount)}</td>
              </tr>
            ))}
          </Table>
        </section>
      </div>
    </>
  )
}
