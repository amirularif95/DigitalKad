import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { invitationDirectory } from './src/config/routes.js'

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

export default defineConfig(() => {
  validatePublicKeys(process.env)
  const site = process.env.PUBLIC_SITE_URL
  const base = (process.env.PAGES_BASE_PATH || '/').replace(/\/+$/, '') + '/'
  const invitationPages = {
    name: 'invitation-pages',
    enforce: 'post',
    transformIndexHtml(html) {
      if (!site) return html
      const publicUrl = new URL(site.replace(/\/+$/, '') + '/').href
      const imageUrl = new URL('images/share.jpg', publicUrl).href
      const invitationUrl = new URL(invitationDirectory, publicUrl).href
      return html.replace(/(<meta property="og:image" content=")[^"]+"/, '$1' + imageUrl + '"')
        .replace('<meta property="og:type"', '<meta property="og:url" content="' + invitationUrl + '" />\n    <meta property="og:type"')
    },
    generateBundle(_, bundle) {
      // Serve direct links to the invitation on static hosts such as GitHub Pages.
      this.emitFile({ type: 'asset', fileName: invitationDirectory + '/index.html', source: bundle['index.html'].source })
    },
  }
  return {
    plugins: [react(), invitationPages],
    base,
    envDir: false,
  }
})
