import test from 'node:test'
import assert from 'node:assert/strict'
import { countdownParts, eventTarget, getNavigationLinks, makeCalendar, publicInvitationUrl, recipientFromSearch } from './event.js'
import { wedding } from './wedding.js'

test('counts down to Malaysia midnight, includes the final second and stops at zero', () => {
  assert.equal(eventTarget, Date.parse('2027-04-10T16:00:00Z'))
  assert.deepEqual(countdownParts(eventTarget, eventTarget - 90061000).values, [1, 1, 1, 1])
  assert.deepEqual(countdownParts(eventTarget, eventTarget - 1).values, [0, 0, 0, 1])
  assert.equal(countdownParts(eventTarget, eventTarget + 1).seconds, 0)
})

test('personalisation is decoded and bounded, and public sharing removes it', () => {
  assert.equal(recipientFromSearch('?to=Keluarga%20Ahmad'), 'Keluarga Ahmad')
  assert.equal(recipientFromSearch('?to=%20%20'), '')
  assert.equal(recipientFromSearch('?to=' + 'a'.repeat(101)), '')
  assert.equal(publicInvitationUrl('https://example.org/digitalkad/?to=Ahmad#/admin'), 'https://example.org/digitalkad/')
})

test('calendar supports all-day dates and confirmed Malaysia event times', () => {
  const allDay = makeCalendar()
  assert.match(allDay, /DTSTART;VALUE=DATE:20270411\r\nDTEND;VALUE=DATE:20270412/)
  assert.match(allDay, /Kuala Kangsar\\, Perak/)
  const timed = makeCalendar({ ...wedding, startTime: '11:30', endTime: '16:00' })
  assert.match(timed, /DTSTART:20270411T033000Z\r\nDTEND:20270411T080000Z/)
})

test('map links use the venue search until both coordinates are set', () => {
  assert.equal(getNavigationLinks().googleMapsUrl, wedding.googleMapsUrl)
  assert.equal(getNavigationLinks({ ...wedding, latitude: 4 }).wazeUrl, wedding.wazeUrl)
  assert.match(getNavigationLinks({ ...wedding, latitude: 4, longitude: 100 }).wazeUrl, /ll=4%2C100/)
})
