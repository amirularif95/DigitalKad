import { wedding } from './wedding.js'

export const coupleNames = (details) => details.brideFirst
  ? [details.brideName, details.groomName] : [details.groomName, details.brideName]
export const eventDateText = (details) => formatMalaysiaDate(weddingDateTime('00:00', details))
export const eventDateNumeric = (details) => details.eventDate.split('-').reverse().join('.')
export const weddingDateTime = (time = '00:00', details = wedding) => new Date(details.eventDate + 'T' + time + details.utcOffset)

export function formatMalaysiaDate(value, includeTime = false) {
  return new Intl.DateTimeFormat('ms-MY', {
    day: 'numeric', month: 'long', year: 'numeric', timeZone: wedding.timezone,
    ...(includeTime ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(new Date(value))
}

export function formatEventTime(time, details = wedding) {
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true, timeZone: details.timezone,
  }).format(weddingDateTime(time, details)).replace(':', '.').replace(/\s+/g, '').toLowerCase()
}

export function countdownParts(target, now = Date.now()) {
  const seconds = Math.max(0, Math.ceil((target - now) / 1000))
  return { seconds, values: [Math.floor(seconds / 86400), Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60, seconds % 60] }
}

export function recipientFromSearch(search) {
  const name = new URLSearchParams(search).get('to')?.trim().replace(/\s+/g, ' ')
  return name && name.length <= 100 ? name : ''
}

export function getNavigationLinks(details = wedding) {
  const { latitude, longitude, googleMapsUrl, wazeUrl } = details
  if (!Number.isFinite(latitude) || !Number.isFinite(longitude)
    || Math.abs(latitude) > 90 || Math.abs(longitude) > 180) return { googleMapsUrl, wazeUrl }
  const query = encodeURIComponent(latitude + ',' + longitude)
  return {
    googleMapsUrl: 'https://www.google.com/maps/search/?api=1&query=' + query,
    wazeUrl: 'https://www.waze.com/ul?ll=' + query + '&navigate=yes',
  }
}

export function invitationShareText(details) {
  return [
    '❤️ UNDANGAN Walimatulurus ❤️',
    details.invitationUrl,
    'Assalamualaikum wbt & Salam Sejahtera,',
    details.shareHosts,
    "Dengan penuh kesyukuran, kami menjemput Dato' | Datin | Tuan | Puan | Encik | Cik seisi keluarga hadir ke majlis perkahwinan anakanda kami",
    coupleNames(details).join(' & '),
    '🗓️ ' + eventDateText(details) + '\n📍 ' + details.venueName,
    details.brideFirst ? 'Mohon kepada tetamu yang hadir untuk menjawab RSVP.'
      : 'Mohon kepada tetamu yang hadir untuk *menjawab RSVP*.',
    details.hashtag,
  ].join('\n\n')
}

const icsEscape = (value) => value.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[;,]/g, '\\$&')
const icsTime = (date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z')

function foldCalendarLine(line) {
  const bytes = new TextEncoder()
  let octets = 0
  let folded = ''
  for (const char of line) {
    const length = bytes.encode(char).length
    if (octets + length > 75) {
      folded += '\r\n '
      octets = 1
    }
    octets += length
    folded += char
  }
  return folded
}

export function makeCalendar(details = wedding, now = new Date()) {
  const names = details.groomName + ' & ' + details.brideName
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//DigitalKad//Jemputan Perkahwinan//MS',
    'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:digitalkad-' + details.eventDate + '@invitation.local',
    'DTSTAMP:' + icsTime(now), 'SUMMARY:' + icsEscape('Majlis Perkahwinan ' + names),
    'LOCATION:' + icsEscape(details.venueName + ', ' + details.venueAddress)]
  if (details.startTime) {
    const start = weddingDateTime(details.startTime, details)
    lines.push('DTSTART:' + icsTime(start))
    if (details.endTime) {
      const end = weddingDateTime(details.endTime, details)
      if (end > start) lines.push('DTEND:' + icsTime(end))
    }
  } else {
    const nextDate = new Date(Date.parse(details.eventDate + 'T00:00:00Z') + 86400000)
    lines.push('DTSTART;VALUE=DATE:' + details.eventDate.replaceAll('-', ''),
      'DTEND;VALUE=DATE:' + icsTime(nextDate).slice(0, 8))
  }
  return [...lines, 'END:VEVENT', 'END:VCALENDAR', ''].map(foldCalendarLine).join('\r\n')
}
