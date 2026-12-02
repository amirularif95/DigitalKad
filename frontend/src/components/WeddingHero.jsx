import { useWedding } from '../config/WeddingContext.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

export default function WeddingHero({ recipient, focusRef }) {
  const wedding = useWedding()
  const [first, second] = wedding.brideFirst
    ? [wedding.brideFullName, wedding.groomFullName] : [wedding.groomFullName, wedding.brideFullName]
  return <header className="wedding-hero" id="utama" data-nav-section tabIndex={-1}>
    <FloralDecoration />
    <div className="hero-content">
      <p className="bismillah" lang="ar" dir="rtl">{wedding.wording.bismillah}</p>
      <p className="hero-title">{wedding.wording.coverTitle}</p>
      <p className="hero-hosts">
        <span>{wedding.hostNames[0]}</span>
        <span className="hero-ampersand">{wedding.hostConnector || '&'}</span>
        <span>{wedding.hostNames[1]}</span>
      </p>
      {recipient && <p className="personal-recipient">Khas buat {recipient}</p>}
      <p className="invitation-copy">{wedding.wording.invitation}</p>
      <Ornament />
      <h1 className="hero-names" ref={focusRef} tabIndex={-1}>
        <span>{first}</span>
        <span className="hero-ampersand">&amp;</span>
        <span>{second}</span>
      </h1>
    </div>
  </header>
}
