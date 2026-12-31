import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { adminOrderAnalytics } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { dateTime, lira } from '../../lib/format'
import { DailyChart } from './DailyChart'
import { Table } from './parts'

export function Overview() {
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
          <dt>Sold so far</dt>
          <dd>{lira(summary.totalRevenue)}</dd>
        </div>
        <div>
          <dt>Paid orders</dt>
          <dd>{summary.totalOrders}</dd>
        </div>
        <div>
          <dt>Customers who bought</dt>
          <dd>{summary.uniqueUsers}</dd>
        </div>
      </dl>

      <section>
        <div className="admin__row">
          <h2>Sold per day</h2>
          <label>
            Show{' '}
            <select value={days} onChange={(event) => setDays(Number(event.target.value))}>
              <option value={7}>last 7 days</option>
              <option value={30}>last 30 days</option>
              <option value={90}>last 90 days</option>
            </select>
          </label>
        </div>
        <DailyChart daily={data.daily} days={days} />
      </section>

      <div className="admin__two">
        <section>
          <h2>Best customers</h2>
          <Table columns={['Customer', 'Orders', 'Total']}>
            {data.topUsers.map((user) => (
              <tr key={user.orderUserId}>
                <td>{user.name ?? `Customer ${user.orderUserId}`}</td>
                <td>{user.orders}</td>
                <td>{lira(user.revenue)}</td>
              </tr>
            ))}
          </Table>
        </section>
        <section>
          <h2>Newest paid orders</h2>
          <Table columns={['Order', 'When', 'Total']}>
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
