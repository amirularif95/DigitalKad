import { useEffect, useState } from 'react'
import { BookOpenText, ChevronLeft, ChevronRight } from 'lucide-react'
import { useWedding } from '../config/WeddingContext.js'
import { formatMalaysiaDate } from '../config/event.js'
import { requestApi } from '../services/api.js'
import { Ornament } from './FloralDecoration.jsx'
import { FormMessage, SubmitButton, useSubmission } from './forms.jsx'

const MESSAGE_MAX_LENGTH = 500

export function Pagination({ page, pageSize, total, onChange }) {
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  if (page <= 1 && lastPage <= 1) return null
  return <nav className="pagination" aria-label="Pilih halaman">
    <button className="icon-button" aria-label="Halaman sebelum" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={18} /></button>
    <span>{page} / {lastPage}</span>
    <button className="icon-button" aria-label="Halaman seterusnya" disabled={page >= lastPage} onClick={() => onChange(page + 1)}><ChevronRight size={18} /></button>
  </nav>
}

export default function Guestbook({ recipient }) {
  const { apiPrefix } = useWedding()
  const [page, setPage] = useState(1)
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)
  const [messageText, setMessageText] = useState('')
  const submission = useSubmission('/guestbook')

  useEffect(() => {
    const controller = new AbortController()
    setData(null)
    setError('')
    requestApi(apiPrefix + '/guestbook?page=' + page, { signal: controller.signal }).then((result) => {
      const lastPage = Math.max(1, Math.ceil(result.total / result.page_size))
      if (page > lastPage) setPage(lastPage)
      else setData(result)
    }).catch((failure) => {
      if (!controller.signal.aborted) setError(failure.message)
    })
    return () => controller.abort()
  }, [apiPrefix, page, reload])

  async function handleSubmit(event) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const name = data.get('guest_name').trim()
    const message = data.get('message').trim()
    if (!name || !message) return submission.invalid('Sila masukkan nama dan ucapan anda.')
    const posted = await submission.submit({ guest_name: name, message }, 'Terima kasih. Ucapan anda akan dipaparkan selepas diluluskan.')
    if (posted) {
      form.reset()
      setMessageText('')
    }
  }

  return <section className="wedding-section guestbook-section" id="ucapan" data-nav-section tabIndex={-1} aria-labelledby="guestbook-title">
    <Ornament />
    <h2 id="guestbook-title">Ucapan &amp; Doa</h2>
    <div className="form-paper">
      <form onSubmit={handleSubmit} aria-busy={!!submission.busy}>
        <fieldset className="form-fields" disabled={submission.busy}>
          <label>Nama Paparan<input name="guest_name" autoComplete="name" defaultValue={recipient} maxLength={150} required /></label>
          <label>Ucapan dan Doa
            <textarea name="message" value={messageText} onChange={(event) => setMessageText(event.target.value)} maxLength={MESSAGE_MAX_LENGTH} rows={4} aria-describedby="public-message-help" required />
            <small id="public-message-help">{MESSAGE_MAX_LENGTH - messageText.length} aksara</small>
          </label>
          <SubmitButton busy={submission.busy}>Hantar Ucapan</SubmitButton>
        </fieldset>
      </form>
      <FormMessage error={submission.error} success={submission.success} />
    </div>
    <div className="guestbook-list" aria-busy={!data && !error}>
      {error && <div className="status-note"><p role="alert">{error}</p><button className="button button-outline" onClick={() => setReload((value) => value + 1)}>Cuba Lagi</button></div>}
      {!data && !error && <p className="status-note" role="status">Memuatkan ucapan…</p>}
      {data?.total === 0 && <div className="status-note empty-guestbook"><BookOpenText size={23} />
        <p>Jadilah yang pertama menitipkan ucapan dan doa buat pasangan pengantin.</p>
      </div>}
      {!!data?.items.length && <ul className="guestbook-entries">
        {data.items.map((item) => <li key={item.id}>
          <p>{item.message}</p>
          <div><strong>{item.guest_name}</strong><time dateTime={item.created_at}>{formatMalaysiaDate(item.created_at)}</time></div>
        </li>)}
      </ul>}
      {data && <Pagination page={page} pageSize={data.page_size} total={data.total} onChange={setPage} />}
    </div>
  </section>
}
