// The same outer page used by production and the lightweight input tests.
import { build } from 'esbuild'
import { readFileSync } from 'node:fs'
const text = (p) => readFileSync(p, 'utf8')
export async function shell() {
  const boot = await build({
    entryPoints: ['src/valley/prologue.js'],
    bundle: true,
    write: false,
    minify: true,
    target: 'es2020',
  })
  const logo = text('src/valley/wordmark.svg')
  // Use the same engraved M at tab size. Thicken the hairlines so
  // the left downstroke still reads against the dark enamel at 16 px.
  const initial = logo.match(/<path d="([^"]+)"/)?.[1]
  if (!initial?.startsWith('M0 100')) throw Error('Missing Meridian initial')
  const sign = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-11 -24 150 150"><rect x="-11" y="-24" width="150" height="150" rx="26" fill="#112426"/><path d="${initial}" fill="#fff1d2" stroke="#fff1d2" stroke-width="6" stroke-linejoin="round"/></svg>`
  const image = 'data:image/webp;base64,' + readFileSync('assets/entry/intake.webp').toString('base64')
  const intro = text('src/valley/prologue.html')
    .replace('ENTRY_PLATE', () => image)
    .replace('/*ARRIVAL_CODE*/', () => boot.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace('ENTRY_WORDMARK', () => logo)
  const html = text('src/valley/play.html')
    .replace('ENTRY_SIGN', () => 'data:image/svg+xml;base64,' + Buffer.from(sign).toString('base64'))
    .replace('/*PLAYER*/', () => text('src/valley/play.css'))
    .replace('ENTRY_WORDMARK', () => logo.replaceAll('ivory', 'parchment'))
    .replace('<!--ARRIVAL-->', () => intro)
  if (html.split('<!--GAME-->').length !== 2 || /\bENTRY_\w+\b|\/\*\w+\*\//.test(html))
    throw Error('Incomplete game shell')
  return html
}
