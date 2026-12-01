import { useState } from 'react'
import { Copy, MessageCircle, Share2 } from 'lucide-react'
import { couple, eventDateNumeric, invitationShareText } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

function ShareInvitation() {
  const [expanded, setExpanded] = useState(false)
  const [feedback, setFeedback] = useState('')
  const message = invitationShareText(window.location.href)

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title: wedding.wording.title + ' ' + couple, text: message })
        return
      } catch (error) {
        if (error.name === 'AbortError') return
      }
    }
    setExpanded((value) => !value)
    setFeedback('')
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(message)
      setFeedback('Teks jemputan telah disalin.')
    } catch {
      setFeedback('Pilih dan salin teks jemputan di bawah.')
    }
  }

  return <div className="sharing">
    <button className="button button-outline" aria-expanded={expanded} onClick={share}><Share2 size={17} /> Kongsi Jemputan</button>
    <div className="share-options" hidden={!expanded}>
      <div className="action-row">
        <button className="button button-outline" onClick={copy}><Copy size={16} /> Salin Jemputan</button>
        <a className="button button-outline" target="_blank" rel="noopener noreferrer"
          href={'https://wa.me/?text=' + encodeURIComponent(message)}><MessageCircle size={16} /> WhatsApp</a>
      </div>
      <textarea aria-label="Teks jemputan WhatsApp" className="share-message" value={message} rows={8}
        readOnly onFocus={(event) => event.target.select()} />
      <p role="status" className="form-feedback">{feedback}</p>
    </div>
    {expanded === false && navigator.share && <button className="share-more" type="button" onClick={() => setExpanded(true)}>Pilihan perkongsian</button>}
  </div>
}

export default function Footer() {
  return <footer className="wedding-footer">
    <FloralDecoration />
    <div className="footer-content">
      <Ornament />
      <p className="closing-prayer">{wedding.wording.prayer}</p>
      <p>{wedding.wording.thanks}</p>
      <p className="script footer-names">{couple}</p>
      <p className="hero-date">{eventDateNumeric}</p>
      {wedding.features.sharing && <ShareInvitation />}
    </div>
  </footer>
}
