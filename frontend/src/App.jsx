import { lazy, Suspense, useEffect, useState } from 'react'
import { invitationDirectories } from './config/routes.js'
import { WeddingContext } from './config/WeddingContext.js'
import { weddings } from './config/wedding.js'
import WeddingPage from './pages/WeddingPage.jsx'

const AdminPage = lazy(() => import('./pages/AdminPage.jsx'))
const basePath = import.meta.env.BASE_URL

export default function App() {
  const [hash, setHash] = useState(() => window.location.hash)
  const { pathname, search } = window.location
  const route = hash.replace(/\/$/, '')
  const adminSide = route === '#/admin' || route === '#/admin/amirul' ? 'amirul'
    : route === '#/admin/azreen' ? 'azreen' : null
  const invitationSide = pathname.slice(basePath.length).split('/')[0] === invitationDirectories.azreen ? 'azreen' : 'amirul'
  const side = adminSide || invitationSide
  const adminHash = '#/admin/' + side
  let redirect = ''

  if (adminSide) {
    if (pathname !== basePath || hash !== adminHash) redirect = basePath + search + adminHash
  } else if (pathname === basePath || pathname === basePath + 'index.html') {
    redirect = basePath + invitationDirectories.amirul + '/' + search + hash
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
  return <WeddingContext.Provider value={weddings[side]}>
    {adminSide
      ? <Suspense fallback={<p className="route-loading" role="status">Memuatkan ruang pentadbir…</p>}><AdminPage key={side} /></Suspense>
      : <WeddingPage key={side} />}
  </WeddingContext.Provider>
}
