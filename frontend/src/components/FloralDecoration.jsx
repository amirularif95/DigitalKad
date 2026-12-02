import { useWedding } from '../config/WeddingContext.js'

export default function FloralDecoration() {
  const { brideFirst } = useWedding()
  const flower = import.meta.env.BASE_URL + (brideFirst ? 'images/azreen-floral.webp' : 'images/floral.webp')
  return <div className="floral-decoration" aria-hidden="true">
    {['top', 'bottom'].map((position) => <img
      className={'floral floral--' + position} key={position} src={flower} alt=""
      width="900" height="900"
    />)}
  </div>
}

export function Ornament({ className = '' }) {
  return <svg className={'ornament ' + className} width="160" height="24" viewBox="0 0 160 24" fill="none" aria-hidden="true">
    <path d="M1 12h47m64 0h47M48 12c8 0 10-6 18-6 4 0 5 3 5 6s-1 6-5 6c-8 0-10-6-18-6Zm64 0c-8 0-10-6-18-6-4 0-5 3-5 6s1 6 5 6c8 0 10-6 18-6ZM80 4l5 8-5 8-5-8Z" stroke="currentColor" strokeWidth=".85"/>
    <circle cx="56" cy="12" r="1.2" fill="currentColor"/><circle cx="104" cy="12" r="1.2" fill="currentColor"/>
  </svg>
}

export function Monogram({ label }) {
  return <div className="monogram" aria-hidden="true">
    <svg viewBox="0 0 104 94" fill="none">
      <path d="M52 4c11 13 33 11 33 28v21c0 17-15 29-33 36-18-7-33-19-33-36V32C19 15 41 17 52 4Z" stroke="currentColor"/>
      <path d="M52 9c11 10 29 10 29 24v20c0 15-12 25-29 32-17-7-29-17-29-32V33c0-14 18-14 29-24Z" stroke="currentColor" strokeWidth=".5"/>
      <path d="M18 67C7 59 8 47 13 43c-10 4-10 17-3 23m76 1c11-8 10-20 5-24 10 4 10 17 3 23M52 0v3m0 87v4" stroke="currentColor" strokeWidth=".75"/>
    </svg>
    <span>{label}</span>
  </div>
}
