import { useEffect, useRef, useState } from 'react'
import { createClient } from '@supabase/supabase-js'
import { ArrowLeft, BookOpenText, Check, Download, ListChecks, LockKeyhole, LogOut, Search, Trash2, X } from 'lucide-react'
import { Pagination } from '../components/Guestbook.jsx'
import { FormMessage } from '../components/forms.jsx'
import { coupleNames, formatMalaysiaDate } from '../config/event.js'
import { invitationDirectories } from '../config/routes.js'
import { useWedding } from '../config/WeddingContext.js'
import { downloadFile, requestApi } from '../services/api.js'
import '../styles/admin.css'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publicKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
const makeAuthClient = () => {
  if (!supabaseUrl || !publicKey) return null
  try {
    return createClient(supabaseUrl, publicKey, { auth: { storage: window.sessionStorage, detectSessionInUrl: false } })
  } catch {
    return null
  }
}
const authClient = makeAuthClient()
const statusLabel = { pending: 'Menunggu', approved: 'Diluluskan', rejected: 'Ditolak' }
const metrics = [
  ['total_submissions', 'Jumlah RSVP'],
  ['attending_submissions', 'Jawapan hadir'],
  ['declined_submissions', 'Jawapan tidak hadir'],
  ['total_guests', 'Tetamu disahkan'],
]

function Login({ unavailable, onLogin }) {
  const wedding = useWedding()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submitting = useRef(false)

  async function signIn(event) {
    event.preventDefault()
    if (submitting.current || unavailable) return
    const data = new FormData(event.currentTarget)
    submitting.current = true
    setBusy(true)
    setError('')
    try {
      const result = await authClient.auth.signInWithPassword({ email: data.get('email').trim(), password: data.get('password') })
      if (result.error) {
        setError(result.error.status && result.error.status < 500
          ? 'Log masuk gagal. Semak e-mel dan kata laluan anda.'
          : 'Perkhidmatan log masuk tidak dapat dicapai. Sila cuba lagi.')
      } else {
        onLogin(result.data.session)
      }
    } catch {
      setError('Perkhidmatan log masuk tidak dapat dicapai. Sila cuba lagi.')
    } finally {
      submitting.current = false
      setBusy(false)
    }
  }

  return <main className="admin-login">
    <LockKeyhole size={27} aria-hidden="true" />
    <p className="eyebrow">{coupleNames(wedding).join(' & ')}</p>
    <h1>Ruang Pentadbir</h1>
    <form onSubmit={signIn}>
      <fieldset className="form-fields" disabled={busy || unavailable}>
        <label>E-mel<input type="email" name="email" autoComplete="username" required /></label>
        <label>Kata laluan<input type="password" name="password" autoComplete="current-password" required /></label>
        <button className="button button-primary" type="submit">{busy ? 'Sedang log masuk…' : 'Log Masuk'}</button>
      </fieldset>
    </form>
    <FormMessage error={unavailable ? 'Akses Supabase belum dikonfigurasi.' : error} />
    <a className="admin-back" href={import.meta.env.BASE_URL + invitationDirectories[wedding.side] + '/'}><ArrowLeft size={16} /> Kembali ke jemputan</a>
  </main>
}

function RSVPTable({ data, busy, onDelete }) {
  return <div className="table-scroll" tabIndex={0} role="region" aria-label="Senarai pengesahan kehadiran">
    <table>
      <thead><tr><th scope="col">Nama</th><th scope="col">Kehadiran</th><th scope="col">Tetamu</th>
        <th scope="col">Tarikh &amp; masa</th><th scope="col">Ucapan peribadi</th><th scope="col">Tindakan</th></tr></thead>
      <tbody>{data.items.map((row) => <tr key={row.id}>
        <th scope="row">{row.guest_name}</th>
        <td><span className={'admin-badge ' + (row.attendance ? 'approved' : 'rejected')}>{row.attendance ? 'Hadir' : 'Tidak hadir'}</span></td>
        <td>{row.guest_count}</td><td><time dateTime={row.created_at}>{formatMalaysiaDate(row.created_at, true)}</time></td>
        <td className="admin-message">{row.message || '—'}</td>
        <td><button className="icon-button danger" type="button" disabled={busy} onClick={() => onDelete(row)} aria-label={'Padam RSVP ' + row.guest_name}><Trash2 size={17} /></button></td>
      </tr>)}</tbody>
    </table>
  </div>
}

function ModerationList({ data, busy, onDelete, onModerate }) {
  return <ul className="moderation-list">
    {data.items.map((row) => <li key={row.id}>
      <div className="moderation-top"><div><strong>{row.guest_name}</strong> <time dateTime={row.created_at}>{formatMalaysiaDate(row.created_at, true)}</time></div>
        <span className={'admin-badge ' + row.status}>{statusLabel[row.status]}</span></div>
      <p className="admin-message">{row.message}</p>
      <div className="moderation-actions">
        {row.status !== 'approved' && <button className="button button-outline" disabled={busy} type="button" onClick={() => onModerate(row, 'approved')}><Check size={17} /> Luluskan</button>}
        {row.status !== 'rejected' && <button className="button button-outline" disabled={busy} type="button" onClick={() => onModerate(row, 'rejected')}><X size={17} /> Tolak</button>}
        <button className="button button-outline danger" disabled={busy} type="button" onClick={() => onDelete(row)}><Trash2 size={17} /> Padam</button>
      </div>
    </li>)}
  </ul>
}

function Dashboard({ token, onLogout }) {
  const wedding = useWedding()
  const adminPath = wedding.apiPrefix + '/admin'
  const [summary, setSummary] = useState(null)
  const [data, setData] = useState(null)
  const [summaryError, setSummaryError] = useState('')
  const [listError, setListError] = useState('')
  const [actionError, setActionError] = useState('')
  const [reload, setReload] = useState(0)
  const [tab, setTab] = useState('rsvp')
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [attendance, setAttendance] = useState('')
  const [status, setStatus] = useState('')
  const [sort, setSort] = useState('newest')
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const rsvpTab = tab === 'rsvp'
  const authorized = !!summary
  const filters = new URLSearchParams()
  if (rsvpTab && search) filters.set('search', search)
  if (rsvpTab && attendance) filters.set('attendance', attendance)
  if (!rsvpTab && status) filters.set('status', status)
  const exportQuery = filters.toString()
  filters.set('sort', sort)
  filters.set('page', page)
  const recordsQuery = filters.toString()

  useEffect(() => {
    const controller = new AbortController()
    setSummaryError('')
    requestApi(adminPath + '/summary', { token, signal: controller.signal }).then(setSummary).catch((error) => {
      if (!controller.signal.aborted) { setSummary(null); setSummaryError(error.message) }
    })
    return () => controller.abort()
  }, [adminPath, token, reload])

  useEffect(() => {
    if (!authorized) return
    const controller = new AbortController()
    setData(null)
    setListError('')
    requestApi(adminPath + '/' + tab + '?' + recordsQuery, { token, signal: controller.signal }).then((result) => {
      const lastPage = Math.max(1, Math.ceil(result.total / result.page_size))
      if (page > lastPage) setPage(lastPage)
      else setData(result)
    }).catch((error) => {
      if (!controller.signal.aborted) setListError(error.message)
    })
    return () => controller.abort()
  }, [adminPath, authorized, token, tab, page, recordsQuery, reload])

  function changeTab(value) {
    if (tab === value) return
    setTab(value)
    setPage(1)
    setData(null)
    setActionError('')
  }

  async function perform(action) {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    setActionError('')
    try { await action() } catch (error) { setActionError(error.message) }
    finally { lock.current = false; setBusy(false) }
  }

  function deleteRow(row) {
    if (!window.confirm('Padam rekod “' + row.guest_name + '”?')) return
    void perform(async () => {
      await requestApi(adminPath + '/' + tab + '/' + row.id, { token, method: 'DELETE' })
      setReload((value) => value + 1)
    })
  }

  function moderate(row, newStatus) {
    void perform(async () => {
      await requestApi(adminPath + '/guestbook/' + row.id + '/status', { token, method: 'PATCH', body: { status: newStatus } })
      setReload((value) => value + 1)
    })
  }

  function exportCsv() {
    void perform(async () => {
      const csv = await requestApi(adminPath + '/rsvp/export?' + exportQuery, { token, responseType: 'blob' })
      downloadFile(csv, wedding.brideFirst ? 'digitalkad-rsvp-azreen.csv' : 'digitalkad-rsvp.csv')
    })
  }

  return <main className="admin-dashboard">
    <header className="admin-header">
      <div><p className="eyebrow">{coupleNames(wedding).join(' & ')}</p><h1>Ruang Pentadbir</h1></div>
      <button className="button button-outline" type="button" onClick={() => perform(onLogout)}><LogOut size={18} /> Log Keluar</button>
    </header>
    {actionError && <p className="admin-notice form-error" role="alert">{actionError}</p>}
    {!summary && !summaryError && <p className="admin-notice" role="status">Menyemak akses pentadbir…</p>}
    {summaryError && <div className="admin-notice"><p role="alert">{summaryError}</p>
      <button className="button button-outline" type="button" onClick={() => setReload((value) => value + 1)}>Cuba Lagi</button></div>}
    {summary && <>
      <dl className="admin-metrics">{metrics.map(([key, label]) => <div key={key}><dt>{label}</dt><dd>{summary[key]}</dd></div>)}</dl>
      <section className="admin-panel" aria-label="Urus rekod tetamu">
        <div className="admin-tabs" aria-label="Jenis rekod">
          <button type="button" aria-pressed={rsvpTab} onClick={() => changeTab('rsvp')}><ListChecks size={19} /> RSVP</button>
          <button type="button" aria-pressed={!rsvpTab} onClick={() => changeTab('guestbook')}><BookOpenText size={19} /> Ucapan &amp; Doa</button>
        </div>
        <div className="admin-filters">
          {rsvpTab && <form className="admin-search" onSubmit={(event) => {
            event.preventDefault()
            setSearch(new FormData(event.currentTarget).get('search').trim())
            setPage(1)
          }}><label>Cari nama<input name="search" type="search" defaultValue={search} maxLength={150} /></label>
            <button className="icon-button" type="submit" aria-label="Cari"><Search size={19} /></button>
          </form>}
          {rsvpTab ? <label>Kehadiran<select value={attendance} onChange={(event) => { setAttendance(event.target.value); setPage(1) }}>
            <option value="">Semua</option><option value="hadir">Hadir</option><option value="tidak_hadir">Tidak hadir</option>
          </select></label> : <label>Status<select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1) }}>
            <option value="">Semua</option>{Object.entries(statusLabel).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
          </select></label>}
          <label>Susunan<select value={sort} onChange={(event) => { setSort(event.target.value); setPage(1) }}>
            <option value="newest">Terbaharu</option><option value="oldest">Terlama</option>
          </select></label>
          {rsvpTab && <button className="button button-outline" type="button" disabled={busy} onClick={exportCsv}><Download size={17} /> Eksport CSV</button>}
        </div>
        {listError && <div className="admin-notice"><p role="alert">{listError}</p>
          <button className="button button-outline" type="button" onClick={() => setReload((value) => value + 1)}>Cuba Lagi</button></div>}
        {!data && !listError && <p className="admin-notice" role="status">Memuatkan rekod…</p>}
        {data && <>{data.items.length
          ? rsvpTab ? <RSVPTable data={data} busy={busy} onDelete={deleteRow} /> : <ModerationList data={data} busy={busy} onDelete={deleteRow} onModerate={moderate} />
          : <p className="admin-notice">Tiada rekod ditemui.</p>}
          <Pagination page={page} pageSize={data.page_size} total={data.total} onChange={setPage} />
        </>}
      </section>
    </>}
  </main>
}

export default function AdminPage() {
  const couple = coupleNames(useWedding()).join(' & ')
  const [session, setSession] = useState(null)
  const [initializing, setInitializing] = useState(!!authClient)
  useEffect(() => {
    document.title = 'Ruang Pentadbir | ' + couple
    if (!authClient) return () => { document.title = couple + ' | Jemputan Majlis Perkahwinan' }
    const { data } = authClient.auth.onAuthStateChange((event, value) => {
      setSession(value)
      setInitializing(false)
    })
    return () => {
      data.subscription.unsubscribe()
      document.title = couple + ' | Jemputan Majlis Perkahwinan'
    }
  }, [couple])

  async function logout() {
    const { error } = await authClient.auth.signOut({ scope: 'local' })
    if (error) throw new Error('Log keluar gagal. Sila cuba lagi.')
    setSession(null)
  }

  if (initializing) return <p className="route-loading" role="status">Menyemak sesi…</p>
  return session ? <Dashboard key={session.user.id} token={session.access_token} onLogout={logout} /> : <Login unavailable={!authClient} onLogin={setSession} />
}
