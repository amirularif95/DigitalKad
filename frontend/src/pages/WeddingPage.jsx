import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AnimatePresence, domAnimation, LazyMotion, MotionConfig } from 'framer-motion'
import { Volume2, VolumeX } from 'lucide-react'
import BottomNavigation from '../components/BottomNavigation.jsx'
import Countdown from '../components/Countdown.jsx'
import Footer from '../components/Footer.jsx'
import Guestbook from '../components/Guestbook.jsx'
import LocationSketch from '../components/LocationSketch.jsx'
import OpeningScreen from '../components/OpeningScreen.jsx'
import RSVPForm from '../components/RSVPForm.jsx'
import WeddingDetails from '../components/WeddingDetails.jsx'
import WeddingHero from '../components/WeddingHero.jsx'
import { recipientFromSearch } from '../config/event.js'
import { useWedding } from '../config/WeddingContext.js'

const musicPreference = 'digitalkad-music'

function rememberMusic(value) {
  try { sessionStorage.setItem(musicPreference, value) } catch { /* The control still works when storage is unavailable. */ }
}

function prefersMusic() {
  try { return sessionStorage.getItem(musicPreference) !== 'paused' } catch { return true }
}

export default function WeddingPage() {
  const wedding = useWedding()
  const musicEnabled = wedding.features.music && !!wedding.musicFile
  const [opened, setOpened] = useState(false)
  const [covered, setCovered] = useState(true)
  const [playing, setPlaying] = useState(false)
  const [musicError, setMusicError] = useState(false)
  const [recipient] = useState(() => recipientFromSearch(window.location.search))
  const invitationPage = useRef(null)
  const heroHeading = useRef(null)
  const audio = useRef(null)

  useLayoutEffect(() => {
    if (!covered) {
      heroHeading.current?.focus({ preventScroll: true })
      return
    }
    const previous = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = previous }
  }, [covered])

  useEffect(() => {
    if (covered || !invitationPage.current || !('IntersectionObserver' in window)
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const observer = new IntersectionObserver((entries) => {
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue
        target.setAttribute('data-revealed', '')
        observer.unobserve(target)
      }
    }, { rootMargin: '0px 0px -48px 0px' })

    invitationPage.current.querySelectorAll('.invitation > *, .wedding-footer')
      .forEach((section) => observer.observe(section))
    return () => observer.disconnect()
  }, [covered])

  async function playMusic() {
    if (!audio.current) return
    setMusicError(false)
    try {
      await audio.current.play()
      rememberMusic('playing')
    } catch (error) {
      if (error.name !== 'AbortError') setMusicError(true)
    }
  }

  function openInvitation() {
    window.scrollTo({ top: 0, behavior: 'instant' })
    if (musicEnabled && prefersMusic()) void playMusic()
    setOpened(true)
  }

  function toggleMusic() {
    if (!playing) return playMusic()
    audio.current.pause()
    rememberMusic('paused')
  }

  return <div className={wedding.brideFirst ? 'azreen-theme' : undefined}><LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion="user">
      {opened && <div className="wedding-page" ref={invitationPage} inert={covered || undefined}>
        <main className="invitation">
          <WeddingHero recipient={recipient} focusRef={heroHeading} />
          {!wedding.brideFirst && <Countdown />}
          <WeddingDetails />
          {wedding.brideFirst && <Countdown />}
          <LocationSketch />
          {wedding.features.rsvp && <RSVPForm recipient={recipient} />}
          {wedding.features.guestbook && <Guestbook recipient={recipient} />}
        </main>
        <Footer />
        {!covered && <BottomNavigation />}
      </div>}
      {musicEnabled && <>
        <audio ref={audio} src={new URL(wedding.musicFile, new URL(import.meta.env.BASE_URL, window.location.origin)).href}
          preload="none" loop onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
          onError={() => { setPlaying(false); setMusicError(true) }} />
        {!covered && <div className="music-control">
          <button className="icon-button" type="button" aria-label={playing ? 'Jeda muzik' : 'Mainkan muzik'} onClick={toggleMusic}>
            {playing ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          {musicError && <small role="status">Muzik tidak dapat dimainkan.</small>}
        </div>}
      </>}
      <AnimatePresence onExitComplete={() => setCovered(false)}>
        {!opened && <OpeningScreen key="cover" recipient={recipient} onOpen={openInvitation} />}
      </AnimatePresence>
    </MotionConfig>
  </LazyMotion></div>
}
