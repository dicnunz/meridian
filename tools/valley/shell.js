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
  const image = 'data:image/webp;base64,' + readFileSync('assets/entry/intake.webp').toString('base64')
  const intro = text('src/valley/prologue.html')
    .replace('ENTRY_PLATE', () => image)
    .replace('/*ARRIVAL_CODE*/', () => boot.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
    .replace('ENTRY_WORDMARK', () => logo)
  const html = text('src/valley/play.html')
    .replace('/*PLAYER*/', () => text('src/valley/play.css'))
    .replace('ENTRY_WORDMARK', () => logo.replaceAll('ivory', 'parchment'))
    .replace('<!--ARRIVAL-->', () => intro)
  if (html.split('<!--GAME-->').length !== 2 || /\bENTRY_\w+\b|\/\*\w+\*\//.test(html))
    throw Error('Incomplete game shell')
  return html
}
