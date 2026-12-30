import { Navigate, NavLink, Link, Route, Routes, useLocation } from 'react-router'
import { Status } from '../../components/Status'
import { Title } from '../../components/Title'
import { useAuth } from '../../hooks/useAuth'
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
  ['', 'Overview', <Overview />],
  ['orders', 'Orders', <AdminOrders />],
  ['products', 'Products', <Products />],
  ['customers', 'Customers', <Customers />],
  ['reviews', 'Reviews', <AdminReviews />],
  ['promo-codes', 'Promo codes', <PromoCodes />],
  ['activity', 'Activity', <Activity />],
] as const

export default function Admin() {
  const { user, loading } = useAuth()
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
        <nav aria-label="Admin">
          {PAGES.map(([path, name]) => (
            <NavLink key={path} to={path ? `/admin/${path}` : '/admin'} end={path === ''}>
              {name}
            </NavLink>
          ))}
        </nav>
        <Link to="/">Back to the shop</Link>
      </header>
      <main className="admin__main" id="content">
        <Routes>
          {PAGES.map(([path, name, page]) => (
            <Route
              key={path}
              path={path}
              element={
                <>
                  <Title>{`${name}, admin`}</Title>
                  <h1>{name}</h1>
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
