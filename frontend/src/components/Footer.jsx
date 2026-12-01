import { Share2 } from 'lucide-react'
import { couple, eventDateNumeric, invitationShareText } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import FloralDecoration, { Ornament } from './FloralDecoration.jsx'

export default function Footer() {
  return <footer className="wedding-footer">
    <FloralDecoration />
    <div className="footer-content">
      <Ornament />
      <p className="closing-prayer">{wedding.wording.prayer}</p>
      <p>{wedding.wording.thanks}</p>
      <p className="script footer-names">{couple}</p>
      <p className="hero-date">{eventDateNumeric}</p>
      {wedding.features.sharing && <div className="sharing">
        <a className="button button-outline" href={'https://wa.me/?text=' + encodeURIComponent(invitationShareText())}
          target="_blank" rel="noopener noreferrer"><Share2 size={17} /> Kongsi Jemputan</a>
      </div>}
      {wedding.features.music && wedding.musicFile && <p className="music-credit">
        Canon in D oleh Johann Pachelbel. Rakaman oleh{' '}
        <a href="https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100301">Kevin MacLeod (Incompetech)</a>{' '}
        (<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).
      </p>}
    </div>
  </footer>
}
