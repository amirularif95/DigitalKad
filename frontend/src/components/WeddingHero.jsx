import { couple, eventDateNumeric } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

export default function WeddingHero({ recipient, focusRef }) {
  return <header className="wedding-hero" id="utama" data-nav-section tabIndex={-1}>
    <FloralDecoration eager />
    <div className="hero-content">
      <p className="eyebrow">{wedding.wording.coverTitle}</p>
      <p className="hero-date">{eventDateNumeric}</p>
      <Ornament />
      <p className="bismillah" lang="ar" dir="rtl">{wedding.wording.bismillah}</p>
      <p className="hero-greeting">{wedding.wording.greeting}</p>
      {recipient && <p className="personal-recipient">Khas buat {recipient}</p>}
      <p className="invitation-copy">{wedding.wording.invitation}</p>
      <h1 className="script hero-names" ref={focusRef} tabIndex={-1}>{couple}</h1>
      <p className="invitation-copy">{wedding.wording.blessing}</p>
      <Ornament />
    </div>
  </header>
}
