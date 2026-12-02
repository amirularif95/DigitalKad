import { m, useReducedMotion } from 'framer-motion'
import { MailOpen } from 'lucide-react'
import { eventDateText, coupleNames } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'
import FloralDecoration, { Monogram, Ornament } from './FloralDecoration.jsx'

function AzreenEnvelope({ names, recipient, onOpen, reducedMotion }) {
  const wedding = useWedding()
  const duration = reducedMotion ? 0 : .78
  const ease = [.76, 0, .24, 1]
  const cover = {
    sealed: { opacity: 1 },
    unsealed: { opacity: 0, transition: { delay: duration * .7, duration: duration * .3 } },
  }
  const panel = (direction) => ({
    sealed: { x: 0 },
    unsealed: { x: direction + '108%', transition: { duration, ease } },
  })

  return <m.div className="opening azreen-opening" initial="sealed" animate="sealed" exit="unsealed" variants={cover}>
    <m.div className="azreen-envelope-backdrop" aria-hidden="true" variants={{
      unsealed: { opacity: 0, transition: { duration: duration * .55 } },
    }} />
    <main className="azreen-envelope" aria-labelledby="cover-title">
      <m.div className="envelope-panel envelope-panel-left" aria-hidden="true" variants={panel('-')} />
      <m.div className="envelope-panel envelope-panel-right" aria-hidden="true" variants={panel('')} />
      <m.div className="envelope-flowers" variants={{ unsealed: { opacity: 0, transition: { duration: duration * .32 } } }}>
        <FloralDecoration />
      </m.div>
      <m.div className="envelope-content" variants={{
        unsealed: { opacity: 0, scale: .97, transition: { duration: duration * .32 } },
      }}>
        <header className="envelope-heading">
          <p className="eyebrow">{wedding.wording.coverTitle}</p>
          <h1 className="script" id="cover-title">{names}</h1>
        </header>
        <button className="envelope-open" type="button" onClick={onOpen}>
          <span className="envelope-seal" aria-hidden="true">A<span>·</span>A</span>
          <span>Buka Jemputan</span>
        </button>
        <div className="envelope-date">
          <p>{wedding.eventDay} <span aria-hidden="true">·</span> {eventDateText(wedding)}</p>
          {recipient && <p className="envelope-recipient">Khas buat {recipient}</p>}
        </div>
      </m.div>
    </main>
  </m.div>
}

export default function OpeningScreen({ recipient, onOpen }) {
  const wedding = useWedding()
  const [first, second] = coupleNames(wedding)
  const reducedMotion = useReducedMotion()
  if (wedding.brideFirst) return <AzreenEnvelope names={first + ' & ' + second}
    recipient={recipient} onOpen={onOpen} reducedMotion={reducedMotion} />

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
