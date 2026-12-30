import { startTransition } from 'react'
import { Navigate, NavLink, Outlet, useLocation, useNavigate } from 'react-router'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useNews } from '../../hooks/useNews'
import './account.css'

export function AccountLayout() {
  const { user, loading, logout } = useAuth()
  const { unread } = useNews()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  if (loading) return <Status />
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(pathname)}`} replace />

  return (
    <div className="page account">
      <nav className="account__nav" aria-label="Your account">
        <NavLink to="/account/orders">Orders</NavLink>
        <NavLink to="/account/saved">Saved</NavLink>
        <NavLink to="/account/news">News{unread > 0 && <b className="count">{unread}</b>}</NavLink>
        <NavLink to="/account/details">Details</NavLink>
        <button
          type="button"
          className="link"
          // Both in one step, otherwise this page sends a signed-out visitor to the sign-in page first.
          onClick={() =>
            startTransition(() => {
              navigate('/')
              logout()
            })
          }
        >
          Sign out
        </button>
      </nav>
      <div>
        <Outlet />
      </div>
    </div>
  )
}
