import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { adminListUsers, adminUpdateUser, type AdminUser } from '../../api/admin'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { pageParams, Pages, Problem, Search, Table, useAction } from './parts'

export function Customers() {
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
        label="Find by name or email"
        onSearch={(text) => {
          setQ(text)
          setPage(1)
        }}
      />
      <Problem error={change.error} />
      <Table columns={['No.', 'Name', 'Email', 'Role', 'Account', 'Change']}>
        {data.items.map((user) => (
          <tr key={user._id}>
            <td>{user.orderUserId}</td>
            <td>{user.name}</td>
            <td>{user.email}</td>
            <td>{user.role === 'admin' ? 'Admin' : 'Customer'}</td>
            <td className={user.isActive ? undefined : 'problem'}>{user.isActive ? 'On' : 'Switched off'}</td>
            <td className="actions">
              {user._id === me?.id ? (
                'This is you'
              ) : (
                <>
                  <button type="button" className="link" onClick={() => change.mutate({ id: user._id, isActive: !user.isActive })}>
                    {user.isActive ? 'Switch off' : 'Switch on'}
                  </button>
                  <button
                    type="button"
                    className="link"
                    onClick={() => change.mutate({ id: user._id, role: user.role === 'admin' ? 'customer' : 'admin' })}
                  >
                    {user.role === 'admin' ? 'Make customer' : 'Make admin'}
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
