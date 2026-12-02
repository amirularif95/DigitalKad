import { useEffect, useState } from 'react'
import { BookHeart, CalendarDays, House, ListChecks, MapPin } from 'lucide-react'
import { useWedding } from '../config/WeddingContext.js'

const items = [
  { id: 'utama', label: 'Utama', Icon: House },
  { id: 'majlis', label: 'Majlis', Icon: CalendarDays },
  { id: 'lokasi', label: 'Lokasi', Icon: MapPin },
  { id: 'rsvp', label: 'RSVP', Icon: ListChecks, feature: 'rsvp' },
  { id: 'ucapan', label: 'Ucapan', Icon: BookHeart, feature: 'guestbook' },
]

export default function BottomNavigation() {
  const { features } = useWedding()
  const [current, setCurrent] = useState('utama')
  useEffect(() => {
    let frame
    const update = () => {
      const marker = window.innerHeight * 0.42
      const visible = items.filter(({ id }) => document.getElementById(id)?.getBoundingClientRect().top <= marker)
      setCurrent(visible.at(-1)?.id || 'utama')
    }
    const schedule = () => {
      if (frame) cancelAnimationFrame(frame)
      frame = requestAnimationFrame(update)
    }
    update()
    window.addEventListener('scroll', schedule, { passive: true })
    window.addEventListener('resize', schedule)
    return () => {
      window.removeEventListener('scroll', schedule)
      window.removeEventListener('resize', schedule)
      cancelAnimationFrame(frame)
    }
  }, [])

  function go(event, id) {
    event.preventDefault()
    const section = document.getElementById(id)
    section?.focus({ preventScroll: true })
    section?.scrollIntoView({ block: 'start' })
    setCurrent(id)
  }

  return <nav className="bottom-navigation" aria-label="Bahagian jemputan">
    {items.filter(({ feature }) => !feature || features[feature]).map(({ id, label, Icon }) => <a key={id} href={'#' + id} onClick={(event) => go(event, id)}
      aria-current={current === id ? 'location' : undefined}>
      <Icon size={21} strokeWidth={1.6} /><span>{label}</span>
    </a>)}
  </nav>
}
