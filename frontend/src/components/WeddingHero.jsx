import { eventDateNumeric } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

export default function WeddingHero({ recipient, focusRef }) {
  return <header className="wedding-hero" id="utama" data-nav-section tabIndex={-1}>
    <FloralDecoration eager />
    <div className="hero-content">
      <p className="hero-hosts">
        <span>{wedding.hostNames[0]}</span>
        <span className="hero-ampersand">&amp;</span>
        <span>{wedding.hostNames[1]}</span>
      </p>
      <p className="eyebrow">{wedding.wording.coverTitle}</p>
      <p className="hero-date">{eventDateNumeric}</p>
      <Ornament />
      <p className="bismillah" lang="ar" dir="rtl">{wedding.wording.bismillah}</p>
      <p className="hero-greeting">{wedding.wording.greeting}</p>
      {recipient && <p className="personal-recipient">Khas buat {recipient}</p>}
      <p className="invitation-copy">{wedding.wording.invitation}</p>
      <h1 className="hero-names" ref={focusRef} tabIndex={-1}>
        <span>{wedding.groomFullName}</span>
        <span className="hero-ampersand">&amp;</span>
        <span>{wedding.brideFullName}</span>
      </h1>
      <Ornament />
    </div>
  </header>
}
