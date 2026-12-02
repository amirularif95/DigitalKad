import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { coupleNames, eventDateText } from './src/config/event.js'
import { invitationDirectories, invitationSite } from './src/config/routes.js'
import { wedding, weddings } from './src/config/wedding.js'

function validatePublicKeys(env) {
  for (const key of [env.VITE_SUPABASE_PUBLISHABLE_KEY, env.VITE_SUPABASE_ANON_KEY]) {
    if (!key || key.startsWith('sb_publishable_')) continue
    try {
      const payload = JSON.parse(Buffer.from(key.split('.')[1], 'base64url').toString('utf8'))
      if (payload.role === 'anon') continue
    } catch {
      // A frontend credential must be a publishable key or an anon JWT.
    }
    throw new Error('Use a Supabase publishable or anon key in frontend environment variables.')
  }
}

function invitationMetadata(html, details, site) {
  const safe = (text) => text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
  const couple = coupleNames(details).join(' & ')
  const title = couple + ' | ' + details.wording.title
  const occasion = details.eventDay + ', ' + eventDateText(details) + ' · ' + details.venueName + ', ' + details.venueAddress
  const invitationUrl = new URL(invitationDirectories[details.side] + '/', site).href
  const imageUrl = new URL(details.shareImage, site).href
  const metadata = {
    'og:title': title,
    'og:description': occasion,
    'og:image': imageUrl,
    'og:image:secure_url': imageUrl,
    'og:image:alt': 'Jemputan majlis perkahwinan ' + couple + ' dengan hiasan bunga cat air.',
  }
  let page = html.replace(/<title>[^<]*<\/title>/, `<title>${safe(title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*"/, `$1${safe(occasion)}"`)
  for (const [property, value] of Object.entries(metadata)) {
    page = page.replace(new RegExp(`(<meta property="${property}" content=")[^"]*"`), `$1${safe(value)}"`)
  }
  return page.replace('<meta property="og:type"', `<link rel="canonical" href="${safe(invitationUrl)}" />\n    <meta property="og:url" content="${safe(invitationUrl)}" />\n    <meta property="og:type"`)
}

export default defineConfig(() => {
  validatePublicKeys(process.env)
  const site = new URL((process.env.PUBLIC_SITE_URL || invitationSite).replace(/\/+$/, '') + '/')
  const base = (process.env.PAGES_BASE_PATH || '/').replace(/\/+$/, '') + '/'
  const invitationPages = {
    name: 'invitation-pages',
    enforce: 'post',
    generateBundle(_, bundle) {
      const index = bundle['index.html']
      const html = String(index.source)
      index.source = invitationMetadata(html, wedding, site)
      for (const [side, directory] of Object.entries(invitationDirectories)) {
        this.emitFile({ type: 'asset', fileName: directory + '/index.html',
          source: invitationMetadata(html, weddings[side], site) })
      }
    },
  }
  return {
    plugins: [react(), invitationPages],
    base,
    envDir: false,
  }
})
