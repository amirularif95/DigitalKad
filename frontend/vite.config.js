import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'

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

export default defineConfig(({ command, mode }) => {
  validatePublicKeys(loadEnv(mode, process.cwd()))
  const site = process.env.PUBLIC_SITE_URL
  const base = command === 'build' ? (process.env.PAGES_BASE_PATH || '/') : '/'
  const sharingMetadata = {
    name: 'invitation-sharing-metadata',
    transformIndexHtml(html) {
      if (!site || command !== 'build') return html
      const publicUrl = new URL(site.replace(/\/+$/, '') + '/').href
      const imageUrl = new URL('images/share.jpg', publicUrl).href
      return html.replace(/(<meta property="og:image" content=")[^"]+"/, '$1' + imageUrl + '"')
        .replace('<meta property="og:type"', '<meta property="og:url" content="' + publicUrl + '" />\n    <meta property="og:type"')
    },
  }
  return {
    plugins: [react(), sharingMetadata],
    base,
    server: { host: 'localhost', port: 5173 },
  }
})
