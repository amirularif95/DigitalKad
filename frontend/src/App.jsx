import { lazy, Suspense, useEffect, useState } from 'react'
import WeddingPage from './pages/WeddingPage.jsx'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const isAdminRoute = () => window.location.hash.replace(/\/$/, '') === '#/admin'

export default function App() {
  const [admin, setAdmin] = useState(isAdminRoute)

  useEffect(() => {
    const updateRoute = () => setAdmin(isAdminRoute())
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  return admin
    ? <Suspense fallback={<p className="route-loading" role="status">Memuatkan ruang pentadbir…</p>}><AdminPage /></Suspense>
    : <WeddingPage />
}
