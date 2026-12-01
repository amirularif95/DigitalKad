import { useEffect, useState } from 'react'
import { wedding } from '../config/wedding.js'
import { formatMalaysiaDate } from '../config/event.js'
import { requestApi } from '../services/api.js'
import { Ornament } from './FloralDecoration.jsx'
import { FormMessage, SubmitButton, useSubmission } from './forms.jsx'

const fullMessage = 'Tempat untuk majlis ini sudah penuh. Anda masih boleh maklumkan jika tidak dapat hadir.'

export default function RSVPForm({ recipient }) {
  const [attendance, setAttendance] = useState('')
  const [guestCount, setGuestCount] = useState(1)
  const [availability, setAvailability] = useState(null)
  const [revision, setRevision] = useState(0)
  const submission = useSubmission('/rsvp')
  const deadline = Date.parse(availability ? availability.closes_at : wedding.rsvpDeadline)
  const closed = Date.now() >= deadline
  const remaining = availability?.remaining_seats
  const maxGuests = Math.min(wedding.maxGuests, remaining ?? wedding.maxGuests)
  const deadlineDay = Number.isFinite(deadline) && formatMalaysiaDate(deadline)
  const endOfDay = deadlineDay && deadlineDay !== formatMalaysiaDate(deadline - 1)

  useEffect(() => {
    const controller = new AbortController()
    const loadAvailability = () => {
      requestApi('/rsvp/status', { signal: controller.signal }).then(setAvailability).catch(() => {
        // Submission still checks capacity on the server if this preview is unavailable.
      })
    }
    loadAvailability()
    window.addEventListener('focus', loadAvailability)
    return () => {
      controller.abort()
      window.removeEventListener('focus', loadAvailability)
    }
  }, [revision])

  async function handleSubmit(event) {
    event.preventDefault()
    if (Date.now() >= deadline) return submission.invalid('Pengesahan kehadiran telah ditutup.')
    const data = new FormData(event.currentTarget)
    const name = data.get('guest_name').trim()
    if (!name) return submission.invalid('Sila masukkan nama anda atau nama keluarga.')
    if (!attendance) return submission.invalid('Sila pilih status kehadiran.')
    const isAttending = attendance === 'yes'
    if (isAttending && maxGuests === 0) return submission.invalid(fullMessage)
    if (isAttending && guestCount > maxGuests) return submission.invalid('Sila pilih bilangan tetamu mengikut baki tempat.')
    const submitted = await submission.submit({
      guest_name: name, attendance: isAttending, guest_count: isAttending ? guestCount : 0,
      message: data.get('message').trim() || null,
    }, isAttending
      ? 'Terima kasih atas pengesahan kehadiran anda. Semoga dipermudahkan segala urusan dan kami menantikan kehadiran anda.'
      : 'Terima kasih kerana memaklumkan kepada kami. Kami amat menghargai doa restu anda.')
    if (!submitted) setRevision((value) => value + 1)
  }

  return <section className="wedding-section rsvp-section" id="rsvp" data-nav-section tabIndex={-1} aria-labelledby="rsvp-title">
    <Ornament />
    <h2 id="rsvp-title">Pengesahan Kehadiran</h2>
    <p className="section-intro">Mohon sahkan kehadiran anda bagi memudahkan urusan persiapan majlis kami.</p>
    {deadlineDay && !closed && <p className="deadline-note">Tarikh tutup RSVP: {endOfDay ? formatMalaysiaDate(deadline - 1) : formatMalaysiaDate(deadline, true)}</p>}
    {!closed && !submission.success && remaining !== undefined && <p className="deadline-note" role="status">
      {remaining === 0 ? fullMessage : 'Baki tempat: ' + remaining + ' orang.'}
    </p>}
    {closed && !submission.success ? <p className="status-note" role="status">Pengesahan kehadiran telah ditutup.</p>
      : <div className="form-paper">
        {!submission.success && <form onSubmit={handleSubmit} aria-busy={!!submission.busy}>
          <fieldset className="form-fields" disabled={submission.busy}>
            <label>Nama / Nama Keluarga<input name="guest_name" autoComplete="name" defaultValue={recipient} maxLength={150} required /></label>
            <label>Pengesahan Kehadiran
              <select name="attendance" required value={attendance} onChange={(event) => setAttendance(event.target.value)}>
                <option value="" disabled>Pilih kehadiran</option>
                <option value="yes" disabled={maxGuests === 0}>Insya-Allah, hadir{maxGuests === 0 ? ' (penuh)' : ''}</option>
                <option value="no">Maaf, tidak dapat hadir</option>
              </select>
            </label>
            {attendance === 'yes' && maxGuests > 0 && <label>Bilangan Tetamu
              <select name="guest_count" value={guestCount > maxGuests ? '' : guestCount}
                onChange={(event) => setGuestCount(Number(event.target.value))} aria-describedby="guest-count-help" required>
                <option value="" disabled>Pilih bilangan tetamu</option>
                {Array.from({ length: maxGuests }, (_, index) => <option key={index + 1} value={index + 1}>{index + 1} orang</option>)}
              </select>
              <small id="guest-count-help">Termasuk diri anda.</small>
            </label>}
            <label>Ucapan dan Doa <span className="optional">(pilihan)</span>
              <textarea name="message" rows={3} maxLength={500} aria-describedby="rsvp-message-help" />
              <small id="rsvp-message-help">Ucapan ini hanya dapat dibaca oleh pihak pengantin.</small>
            </label>
            <SubmitButton busy={submission.busy} disabled={attendance === 'yes' && maxGuests === 0}>Hantar Pengesahan</SubmitButton>
          </fieldset>
        </form>}
        <FormMessage error={submission.error} success={submission.success} />
      </div>}
  </section>
}
