import { Share2 } from 'lucide-react'
import { coupleNames, eventDateNumeric, invitationShareText } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

export default function Footer() {
  const wedding = useWedding()
  return <footer className="wedding-footer">
    <FloralDecoration />
    <div className="footer-content">
      <Ornament />
      <p className="closing-prayer">{wedding.wording.prayer}</p>
      <p>{wedding.wording.thanks}</p>
      <p className="script footer-names">{coupleNames(wedding).join(' & ')}</p>
      <p className="hero-date">{eventDateNumeric(wedding)}</p>
      {wedding.features.sharing && <div className="sharing">
        <a className="button button-outline" href={'https://wa.me/?text=' + encodeURIComponent(invitationShareText(wedding))}
          target="_blank" rel="noopener noreferrer"><Share2 size={17} /> Kongsi Jemputan</a>
      </div>}
    </div>
  </footer>
}
