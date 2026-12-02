import { lazy, Suspense, useEffect, useState } from 'react'
import { adminHash, invitationDirectory } from './config/routes.js'
import WeddingPage from './pages/WeddingPage.jsx'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const basePath = import.meta.env.BASE_URL

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash)
  const { pathname, search } = window.location
  const route = hash.replace(/\/$/, '')
  const admin = route === adminHash || route === '#/admin'
  let redirect = ''

  if (admin) {
    if (pathname !== basePath || hash !== adminHash) redirect = basePath + search + adminHash
  } else if (pathname === basePath || pathname === basePath + 'index.html') {
    redirect = basePath + invitationDirectory + '/' + search + hash
  }

  useEffect(() => {
    const updateRoute = () => setHash(window.location.hash)
    window.addEventListener('hashchange', updateRoute)
    return () => window.removeEventListener('hashchange', updateRoute)
  }, [])

  useEffect(() => {
    if (redirect) window.location.replace(redirect)
  }, [redirect])

  if (redirect) return null
  return admin
    ? <Suspense fallback={<p className="route-loading" role="status">Memuatkan ruang pentadbir…</p>}><AdminPage /></Suspense>
    : <WeddingPage />
}
