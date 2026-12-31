import { Navigate, NavLink, Outlet, useLocation } from 'react-router'
import { Status } from '../../components/Status'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { useNews } from '../../hooks/useNews'
import { useSignOut } from '../../hooks/useSignOut'
import './account.css'

export function AccountLayout() {
  const { t } = useLang()
  const { user, loading } = useAuth()
  const { unread } = useNews()
  const { pathname } = useLocation()
  const signOut = useSignOut()
  if (loading) return <Status />
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(pathname)}`} replace />

  return (
    <div className="page account">
      <nav className="account__nav" aria-label={t.account.nav}>
        <p>
          <strong>
            <bdi>{user.name}</bdi>
          </strong>
          <span>{user.email}</span>
        </p>
        <NavLink to="/account/orders">{t.account.orders}</NavLink>
        <NavLink to="/account/saved">{t.account.saved}</NavLink>
        <NavLink to="/account/news">
          {t.account.news}
          {unread > 0 && <b className="count">{unread}</b>}
        </NavLink>
        <NavLink to="/account/details">{t.account.details}</NavLink>
        <button type="button" onClick={signOut}>
          {t.account.signOut}
        </button>
      </nav>
      <div className="account__main">
        <Outlet />
      </div>
    </div>
  )
}
