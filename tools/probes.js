// Rebuild from a working dist. Keep the validation in panoramas.js so
// that a missing face or an old survey cannot silently change the layout.
import { execFileSync } from 'node:child_process'
import { launch } from './valley/browser.js'
import { audit } from './valley/spherical.js'

const root = process.argv[2] || 'dist'
const face = +(process.argv[3] || 392)
const file = process.argv[4] || 'assets/gloss.webp'
const out = 'probe-' + Date.now()
const app = await launch({ root, query: 'still&look=intake' })
try {
  await app.ready()
  await audit(app.page, { out, face })
} finally {
  await app.finish()
}
execFileSync(process.execPath, ['tools/valley/panoramas.js', 'qa/works/tmp/' + out, file], {
  stdio: 'inherit',
})
