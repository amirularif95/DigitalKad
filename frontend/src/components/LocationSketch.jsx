import { MapPin, Navigation } from 'lucide-react'
import { getNavigationLinks } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'
import { Ornament } from './FloralDecoration.jsx'

export default function LocationSketch() {
  const wedding = useWedding()
  const { googleMapsUrl, wazeUrl } = getNavigationLinks(wedding)
  return <section className="wedding-section location-section" id="lokasi" data-nav-section tabIndex={-1} aria-labelledby="location-title">
    <Ornament />
    <h2 id="location-title">Lokasi Majlis</h2>
    <p className="section-intro">{wedding.venueName}, {wedding.venueAddress}</p>
    {wedding.mapImage && <figure className="map-card">
      <img className="location-map" src={import.meta.env.BASE_URL + wedding.mapImage}
        width="700" height="510"
        alt="Peta berskala 500 meter dengan pin Dewan MPKK Sayong Lembah, Sungai Perak dan Jambatan Sultan Abdul Jalil Shah." />
    </figure>}
    <div className="action-row">
      <a className="button button-outline" href={googleMapsUrl} target="_blank" rel="noopener noreferrer"><MapPin size={17} /> Google Maps</a>
      <a className="button button-outline" href={wazeUrl} target="_blank" rel="noopener noreferrer"><Navigation size={17} /> Waze</a>
    </div>
  </section>
}
