import { CalendarDays, Clock3, MapPin, Phone } from 'lucide-react'
import { eventDateNumeric, eventDateText, formatEventTime } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'
import { Ornament } from './FloralDecoration.jsx'

export default function WeddingDetails() {
  const wedding = useWedding()
  const time = wedding.startTime && [wedding.startTime, wedding.endTime].filter(Boolean)
    .map((value) => formatEventTime(value, wedding)).join(' - ')
  const date = wedding.brideFirst ? wedding.eventDay + ' | ' + eventDateNumeric(wedding)
    : wedding.eventDay + ', ' + eventDateText(wedding)

  return <section className="wedding-section details-section" id="majlis" data-nav-section tabIndex={-1} aria-labelledby="details-title">
    <Ornament />
    <h2 id="details-title">Maklumat Majlis</h2>
    <div className="details-grid">
      <div className="detail"><MapPin aria-hidden="true" /><h3>Tempat</h3><p>{wedding.brideFirst
        ? wedding.venueName.toUpperCase() : <>{wedding.venueName}<br />{wedding.venueAddress}</>}</p></div>
      <div className="detail"><CalendarDays aria-hidden="true" /><h3>{wedding.brideFirst ? 'Tarikh' : 'Hari & Tarikh'}</h3><p>{wedding.brideFirst ? date.toUpperCase() : date}</p></div>
    </div>
    {time && <div className="detail"><Clock3 aria-hidden="true" /><h3>Masa</h3><p>{wedding.brideFirst ? time.toUpperCase() : time}</p></div>}
    {!!wedding.contacts.length && <div className="contacts"><h3>Hubungi</h3>
      <div className="action-row">{wedding.contacts.map(([name, number]) => <a className="button button-outline" key={name} href={'tel:+60' + number.slice(1)}><Phone size={17} aria-hidden="true" /> <span>{name}<small>{number}</small></span></a>)}</div>
    </div>}
  </section>
}
