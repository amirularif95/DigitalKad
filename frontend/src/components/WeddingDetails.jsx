import { CalendarDays, Clock3, Download, MapPin, Phone } from 'lucide-react'
import { eventDateText, formatEventTime, makeCalendar } from '../config/event.js'
import { wedding } from '../config/wedding.js'
import { downloadFile } from '../services/api.js'
import { Ornament } from './FloralDecoration.jsx'

export default function WeddingDetails() {
  const contacts = [[wedding.groomName, wedding.groomPhone], [wedding.brideName, wedding.bridePhone]].filter(([, number]) => number)
  const saveDate = () => downloadFile(new Blob([makeCalendar()], { type: 'text/calendar;charset=utf-8' }), 'jemputan-amirul-azreen.ics')

  return <section className="wedding-section details-section" id="majlis" data-nav-section tabIndex={-1} aria-labelledby="details-title">
    <Ornament />
    <h2 id="details-title">Maklumat Majlis</h2>
    <div className="details-grid">
      <div className="detail"><CalendarDays aria-hidden="true" /><h3>Hari &amp; Tarikh</h3><p>{wedding.eventDay}, {eventDateText}</p></div>
      {wedding.startTime && <div className="detail"><Clock3 aria-hidden="true" /><h3>Masa</h3>
        <p>{formatEventTime(wedding.startTime)}{wedding.endTime && ' – ' + formatEventTime(wedding.endTime)}</p></div>}
      <div className="detail"><MapPin aria-hidden="true" /><h3>Tempat</h3><p>{wedding.venueName}<br />{wedding.venueAddress}</p></div>
    </div>
    <button className="button button-outline" onClick={saveDate}><Download size={17} /> Simpan Tarikh</button>
    {!!contacts.length && <div className="contacts"><h3>Hubungi</h3>
      <div className="action-row">{contacts.map(([name, number]) => <a className="button button-outline" key={name} href={'tel:' + number}><Phone size={17} /> {name}</a>)}</div>
    </div>}
  </section>
}
