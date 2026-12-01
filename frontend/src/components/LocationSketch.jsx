import { MapPin, Navigation } from 'lucide-react'
import { getNavigationLinks } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import { Ornament } from './FloralDecoration.jsx'

export default function LocationSketch() {
  const { googleMapsUrl, wazeUrl } = getNavigationLinks()
  return <section className="wedding-section location-section" id="lokasi" data-nav-section tabIndex={-1} aria-labelledby="location-title">
    <Ornament />
    <h2 id="location-title">Lokasi Majlis</h2>
    <p className="section-intro">{wedding.venueName}, {wedding.venueAddress}</p>
    <figure className="map-card">
      <svg className="location-map" viewBox="0 0 460 335" role="img" aria-labelledby="map-title map-description">
        <title id="map-title">Lakaran kawasan Kuala Kangsar dan Sayong</title>
        <desc id="map-description">Sungai Perak, Jambatan Sultan Abdul Jalil dan Sayong Lembah dalam lakaran konsep. Nama dewan tertera pada label berasingan.</desc>
        <defs>
          <pattern id="map-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#b8a57c" strokeOpacity=".14" /></pattern>
          <g id="map-tree" stroke="#798565" strokeWidth="1.15" fill="#d9dfc4">
            <path d="M0 13v6M-9 12C-11 8-6 6-6 2c0-3 3-5 6-8 3 3 6 5 6 8 0 4 5 6 3 10-2 5-6 1-9 3-3-2-7 2-9-3Z"/>
          </g>
        </defs>
        <rect width="460" height="335" fill="#f8f0dd" />
        <rect x="12" y="12" width="436" height="311" rx="2" fill="url(#map-grid)" stroke="#ad8c55" strokeWidth=".8" />
        <path d="M187 12c-10 39 5 70 38 106 30 34 16 64-15 91-36 32-38 60-23 114h49c-13-48-10-72 11-95 32-33 54-75 15-126-27-35-40-58-28-90Z" fill="#c9d8cf" stroke="#97ad9d" />
        <path d="M201 28c-2 34 17 60 45 96m9 21c9 22 1 51-12 66m-16 18c-20 19-27 45-17 73" fill="none" stroke="#f3f4e6" strokeWidth="1.2" strokeDasharray="5 6" />
        <path d="M195 158h95m-95 14h95m-90-14v14m9-14v14m9-14v14m49-14v14m9-14v14m9-14v14" stroke="#9e7d50" strokeWidth="2" fill="#eadac0" />
        <path d="M199 165h86" stroke="#aa8b59" strokeWidth=".65" strokeDasharray="4 4" />
        <g fill="#544331" fontFamily="Cormorant Garamond, Georgia, serif" textAnchor="middle" fontWeight="600">
          <text x="112" y="130" fontSize="24">Kuala Kangsar</text>
          <text x="352" y="96" fontSize="24">Sayong</text>
          <text x="353" y="200" fontSize="24">Sayong Lembah</text>
          <text x="125" y="165" fontSize="20">Jambatan Sultan</text><text x="125" y="187" fontSize="20">Abdul Jalil</text>
          <text x="224" y="92" fill="#4f675b" transform="rotate(52 224 92)" fontSize="21">Sungai Perak</text>
        </g>
        <g opacity=".94">
          <use href="#map-tree" x="62" y="69"/><use href="#map-tree" x="80" y="56"/><use href="#map-tree" x="99" y="72"/>
          <use href="#map-tree" x="339" y="50"/><use href="#map-tree" x="355" y="40"/><use href="#map-tree" x="371" y="49"/>
          <use href="#map-tree" x="59" y="220"/><use href="#map-tree" x="76" y="231"/><use href="#map-tree" x="96" y="217"/>
          <use href="#map-tree" x="365" y="236"/><use href="#map-tree" x="385" y="220"/><use href="#map-tree" x="402" y="235"/>
        </g>
        <rect x="67" y="271" width="326" height="34" rx="2" fill="#fcf5e7" stroke="#a7834f" />
        <path d="M87 281a5 5 0 0 0-5 5c0 3 5 8 5 8s5-5 5-8a5 5 0 0 0-5-5Z" fill="none" stroke="#987244" /><circle cx="87" cy="286" r="1.5" fill="#987244" />
        <text x="240" y="294" fill="#5c4632" textAnchor="middle" fontFamily="Cormorant Garamond, Georgia, serif" fontSize="22" fontWeight="600">{wedding.venueName}</text>
      </svg>
      <figcaption>Lakaran panduan kawasan — tidak mengikut skala.</figcaption>
    </figure>
    <div className="action-row">
      <a className="button button-outline" href={googleMapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={17} /> Google Maps</a>
      <a className="button button-outline" href={wazeUrl} target="_blank" rel="noopener noreferrer"><Navigation size={17} /> Waze</a>
    </div>
  </section>
}
