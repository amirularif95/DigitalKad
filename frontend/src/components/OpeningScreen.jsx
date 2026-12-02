import { m, useReducedMotion } from 'framer-motion'
import { MailOpen } from 'lucide-react'
import { eventDateText, coupleNames } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'
import FloralDecoration, { Monogram, Ornament } from './FloralDecoration.jsx'

export default function OpeningScreen({ recipient, onOpen }) {
  const wedding = useWedding()
  const [first, second] = coupleNames(wedding)
  const reducedMotion = useReducedMotion()
  return <m.div className="opening" initial={{ opacity: 1 }} exit={{ opacity: 0 }}
    transition={{ duration: reducedMotion ? 0 : 0.48, ease: 'easeInOut' }}>
    <main className="cover-card" aria-labelledby="cover-title">
      <FloralDecoration />
      <div className="cover-border" aria-hidden="true">
        {['top-left', 'top-right', 'bottom-left', 'bottom-right'].map((corner) =>
          <span key={corner} className={'cover-corner cover-corner--' + corner} />)}
      </div>
      <div className="cover-content">
        <Monogram label={first[0] + ' · ' + second[0]} />
        <p className="eyebrow cover-title">{wedding.wording.coverTitle}</p>
        <h1 className="cover-names" id="cover-title" aria-label={first + ' & ' + second}>
          <span>{first}</span><span className="cover-amp">&amp;</span><span>{second}</span>
        </h1>
        <Ornament />
        <p className="cover-date"><span>{wedding.eventDay}</span><span className="date-separator" aria-hidden="true" /><span>{eventDateText(wedding)}</span></p>
        {recipient && <p className="cover-recipient">Khas buat {recipient}</p>}
        <button className="button cover-button" onClick={onOpen}><MailOpen size={18} /> Buka Jemputan</button>
      </div>
    </main>
  </m.div>
}
