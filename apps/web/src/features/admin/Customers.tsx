import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { adminListUsers, adminUpdateUser, type AdminUser } from '../../api/admin'
import { Problem } from '../../components/Problem'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { pageParams, Pages, Search, Table, useAction } from './parts'

export function Customers() {
  const { t } = useLang()
  const { token, user: me } = useAuth()
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const { data, error, refetch } = useQuery({
    queryKey: ['admin-users', q, page],
    queryFn: () => adminListUsers(token, { q, ...pageParams(page) }),
    placeholderData: (before) => before,
    staleTime: 0,
  })
  const change = useAction(
    ({ id, ...values }: { id: string } & Partial<Pick<AdminUser, 'role' | 'isActive'>>) => adminUpdateUser(id, values, token),
    ['admin-users'],
  )
  if (error) return <Status error={error} retry={refetch} />
  if (!data) return <Status />

  return (
    <>
      <Search
        label={t.admin.findCustomer}
        onSearch={(text) => {
          setQ(text)
          setPage(1)
        }}
      />
      <Problem error={change.error} />
      <Table columns={[t.admin.number, t.common.name, t.common.email, t.admin.role, t.admin.account, t.admin.change]}>
        {data.items.map((user) => (
          <tr key={user._id}>
            <td>{user.orderUserId}</td>
            <td>
              <bdi>{user.name}</bdi>
            </td>
            <td>{user.email}</td>
            <td>{user.role === 'admin' ? t.admin.roleAdmin : t.admin.roleCustomer}</td>
            <td>
              <span className={user.isActive ? 'badge badge--paid' : 'badge badge--cancelled'}>{user.isActive ? t.admin.on : t.admin.switchedOff}</span>
            </td>
            <td className="actions">
              {user._id === me?.id ? (
                t.admin.you
              ) : (
                <>
                  <button type="button" className="link" onClick={() => change.mutate({ id: user._id, isActive: !user.isActive })}>
                    {user.isActive ? t.admin.switchOff : t.admin.switchOn}
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => change.mutate({ id: user._id, role: user.role === 'admin' ? 'customer' : 'admin' })}
                  >
                    {user.role === 'admin' ? t.admin.makeCustomer : t.admin.makeAdmin}
                  </button>
                </>
              )}
            </td>
          </tr>
        ))}
      </Table>
      <Pages page={page} total={data.total} onChange={setPage} />
    </>
  )
}
