import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { adminAuditLogs, adminOpsOverview } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { dateTime } from '../../lib/format'
import { pageParams, Pages, Table } from './parts'

const ACTIONS: Record<string, string> = {
  'admin.user.update': 'Changed an account',
  'admin.user.delete': 'Deleted an account',
  'admin.review.delete': 'Deleted a review',
  'admin.product.create': 'Added a product',
  'admin.product.update': 'Changed a product',
  'admin.product.delete': 'Deleted a product',
  'admin.promotion.upsert': 'Added a promo code',
  'admin.promotion.toggle': 'Switched a promo code on or off',
  'admin.promotion.delete': 'Deleted a promo code',
  'admin.order.cancel': 'Cancelled an order',
  'admin.order.shipment': 'Sent or delivered an order',
}

/** Are all services working, and who changed what. */
export function Activity() {
  const { token } = useAuth()
  const [page, setPage] = useState(1)
  const services = useQuery({
    queryKey: ['services'],
    queryFn: () => adminOpsOverview(token),
    refetchInterval: 5_000,
    staleTime: 0,
  })
  const log = useQuery({
    queryKey: ['audit-log', page],
    queryFn: () => adminAuditLogs(token, pageParams(page)),
    placeholderData: (before) => before,
    staleTime: 0,
  })

  return (
    <>
      <section>
        <h2>Services right now</h2>
        {services.error ? (
          <Status error={services.error} retry={services.refetch} />
        ) : (
          <ul className="services">
            {Object.entries({ gateway: services.data?.gateway ?? '…', ...services.data?.services }).map(([name, state]) => (
              <li key={name} className={state === 'down' ? 'problem' : undefined}>
                <strong>{name}</strong> {state === 'up' ? 'working' : state}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2>What admins changed</h2>
        {log.error ? (
          <Status error={log.error} retry={log.refetch} />
        ) : !log.data ? (
          <Status />
        ) : (
          <>
            <Table columns={['When', 'Who', 'What', 'On']}>
              {log.data.items.map((entry) => (
                <tr key={entry.id}>
                  <td>{dateTime(entry.createdAt)}</td>
                  <td>{entry.actor?.email}</td>
                  <td>{ACTIONS[entry.action] ?? entry.action}</td>
                  <td>{entry.target.replace(':', ' ')}</td>
                </tr>
              ))}
            </Table>
            <Pages page={page} total={log.data.total} onChange={setPage} />
          </>
        )}
      </section>
    </>
  )
}
