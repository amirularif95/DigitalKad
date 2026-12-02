import { useEffect, useState } from 'react'
import { countdownParts, weddingDateTime } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'

const labels = ['Hari', 'Jam', 'Minit', 'Saat']

export default function Countdown() {
  const wedding = useWedding()
  const eventTarget = weddingDateTime(wedding.startTime ?? undefined, wedding).getTime()
  const [countdown, setCountdown] = useState(() => countdownParts(eventTarget))
  const finished = countdown.seconds === 0
  useEffect(() => {
    if (finished) return
    const interval = setInterval(() => setCountdown(countdownParts(eventTarget)), 1000)
    return () => clearInterval(interval)
  }, [eventTarget, finished])

  return <section className="countdown-section" aria-labelledby="countdown-title">
    <h2 className="eyebrow" id="countdown-title">{finished ? 'Hari Bahagia Kami' : 'Menghitung Hari'}</h2>
    {!finished && <dl className="countdown" aria-label="Kiraan detik menuju majlis">
      {labels.map((label, index) => <div key={label}>
        <dt>{label}</dt><dd>{String(countdown.values[index]).padStart(2, '0')}</dd>
      </div>)}
    </dl>}
  </section>
}
