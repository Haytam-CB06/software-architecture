import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { HomePage } from './features/home/HomePage'

// The old screens stay reachable until each one is redesigned.
const OldShop = lazy(() => import('./legacy/OldShop'))

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route
        path="*"
        element={
          <Suspense>
            <OldShop />
          </Suspense>
        }
      />
    </Routes>
  )
}
