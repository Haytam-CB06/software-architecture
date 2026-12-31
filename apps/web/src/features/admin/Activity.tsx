import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { adminAuditLogs, adminOpsOverview } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { pageParams, Pages, Table } from './parts'

/** Are all services working, and who changed what. */
export function Activity() {
  const { t, dateTime } = useLang()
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
        <h2>{t.admin.services}</h2>
        {services.error ? (
          <Status error={services.error} retry={services.refetch} />
        ) : (
          <ul className="services">
            {Object.entries({ gateway: services.data?.gateway ?? '…', ...services.data?.services }).map(([name, state]) => (
              <li key={name} className={state === 'down' ? 'is-down' : undefined}>
                <strong>{name}</strong>
                {state === 'up' ? t.admin.working : state === 'down' ? t.admin.down : state}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section>
        <h2>{t.admin.changed}</h2>
        {log.error ? (
          <Status error={log.error} retry={log.refetch} />
        ) : !log.data ? (
          <Status />
        ) : (
          <>
            <Table columns={[t.admin.when, t.admin.who, t.admin.what, t.admin.target]}>
              {log.data.items.map((entry) => (
                <tr key={entry.id}>
                  <td>{dateTime(entry.createdAt)}</td>
                  <td>{entry.actor?.email}</td>
                  <td>{t.admin.actions[entry.action] ?? entry.action}</td>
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
