import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router'
import { Layout } from './components/Layout'
import { NotFound } from './components/NotFound'
import { Status } from './components/Status'
import { AccountLayout } from './features/account/AccountLayout'
import { Details } from './features/account/Details'
import { News } from './features/account/News'
import { Orders } from './features/account/Orders'
import { Saved } from './features/account/Saved'
import { SignIn } from './features/account/SignIn'
import { BasketPage } from './features/basket/BasketPage'
import { ProductPage } from './features/catalog/ProductPage'
import { ShopPage } from './features/catalog/ShopPage'
import { HelpPage } from './features/help/HelpPage'
import { HomePage } from './features/home/HomePage'
import { OrderPage } from './features/orders/OrderPage'

// Customers never download the admin code.
const Admin = lazy(() => import('./features/admin/Admin'))

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />
        <Route path="shop" element={<ShopPage />} />
        <Route path="product/:id" element={<ProductPage />} />
        <Route path="basket" element={<BasketPage />} />
        <Route path="help" element={<HelpPage />} />
        <Route path="sign-in" element={<SignIn />} />
        <Route path="register" element={<SignIn register />} />
        <Route path="account" element={<AccountLayout />}>
          <Route index element={<Navigate to="orders" replace />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:id" element={<OrderPage />} />
          <Route path="saved" element={<Saved />} />
          <Route path="news" element={<News />} />
          <Route path="details" element={<Details />} />
        </Route>
        <Route path="*" element={<NotFound what="page" />} />
      </Route>
      <Route
        path="admin/*"
        element={
          <Suspense fallback={<Status />}>
            <Admin />
          </Suspense>
        }
      />
    </Routes>
  )
}
