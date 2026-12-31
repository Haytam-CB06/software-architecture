import { Navigate, NavLink, Link, Route, Routes, useLocation } from 'react-router'
import { LanguagePicker } from '../../components/LanguagePicker'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
import { useLang } from '../../hooks/useLang'
import { useSignOut } from '../../hooks/useSignOut'
import { SHOP } from '../../shop'
import { Activity } from './Activity'
import { AdminOrders } from './AdminOrders'
import { AdminReviews } from './AdminReviews'
import { Customers } from './Customers'
import { Overview } from './Overview'
import { Products } from './Products'
import { PromoCodes } from './PromoCodes'
import './admin.css'

const PAGES = [
  ['', 'overview', <Overview />],
  ['orders', 'orders', <AdminOrders />],
  ['products', 'products', <Products />],
  ['customers', 'customers', <Customers />],
  ['reviews', 'reviews', <AdminReviews />],
  ['promo-codes', 'promoCodes', <PromoCodes />],
  ['activity', 'activity', <Activity />],
] as const

export default function Admin() {
  const { t } = useLang()
  const { user, loading } = useAuth()
  const signOut = useSignOut()
  const { pathname } = useLocation()
  if (loading) return <Status />
  if (!user) return <Navigate to={`/sign-in?next=${encodeURIComponent(pathname)}`} replace />
  // Only for comfort. The gateway checks the admin role on every request.
  if (user.role !== 'admin') return <Navigate to="/" replace />

  return (
    <div className="admin">
      <header className="admin__side">
        <Link className="wordmark" to="/">
          {SHOP.name}
        </Link>
        <nav aria-label={t.admin.nav}>
          {PAGES.map(([path, name]) => (
            <NavLink key={path} to={path ? `/admin/${path}` : '/admin'} end={path === ''}>
              {t.admin[name]}
            </NavLink>
          ))}
        </nav>
        <div className="admin__foot">
          <LanguagePicker />
          <Link to="/">{t.admin.back}</Link>
          <button type="button" className="link" onClick={signOut}>
            {t.account.signOut}
          </button>
        </div>
      </header>
      <main className="admin__main" id="content">
        <Routes>
          {PAGES.map(([path, name, page]) => (
            <Route
              key={path}
              path={path}
              element={
                <>
                  <Title>{`${t.admin[name]}, ${t.header.admin}`}</Title>
                  <h1>{t.admin[name]}</h1>
                  {page}
                </>
              }
            />
          ))}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </main>
    </div>
  )
}
