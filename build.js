import { signature } from './src/signature.js'
import { survey, archive } from './tools/encode.js'
import { build } from 'esbuild'
import fs from 'node:fs'
const entry = await build({
  entryPoints: ['src/arrival.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const arrival = fs
  .readFileSync('src/arrival.html', 'utf8')
  .replace('/*ARRIVAL_CODE*/', () => entry.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
  .replace('ENTRY_LOGO', () => signature)
  .replace(
    /ENTRY_(GARDEN|FARM|FLIGHT)/g,
    (_, file) =>
      'data:image/webp;base64,' +
      fs.readFileSync('assets/entry/' + file.toLowerCase() + '.webp').toString('base64'),
  )
  .replace(
    'APPROACH_IMAGE',
    () => 'data:image/jpeg;base64,' + fs.readFileSync('assets/approach.jpg').toString('base64'),
  )
const workshop = await build({
  entryPoints: ['src/workshop.js'],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
})
// The little panorama that visitors can take home is a second, self-contained
// HTML document. Its inline program has no game resources or external requests.
const enclosed = await build({
  entryPoints: ['lookouts/enclosure.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const panoramaPage = fs
  .readFileSync('lookouts/enclosure.html', 'utf8')
  .replace('/*__SPHERE__*/', () => enclosed.outputFiles[0].text.replace(/<\/script/gi, '<\\/script'))
const symbols = !!process.env.MERIDIAN_SYMBOLS
const res = await build({
  ...(symbols ? { sourcemap: 'external', sourcesContent: false, outfile: 'meridian.js' } : {}),
  // Five independent clients share the identical worker. Keep a single
  // copy in the offline page even when several workers run concurrently.
  banner: { js: 'const WORKSHOP_SOURCE=' + JSON.stringify(workshop.outputFiles[0].text) + ';' },
  plugins: process.env.MERIDIAN_PROFILE ? [(await import('./tools/instrument.js')).instrument()] : [],
  entryPoints: ['src/main.js'],
  define: { SPHERE_PAGE: JSON.stringify(panoramaPage) },
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
})
const embedded = Object.fromEntries(
  fs
    .readdirSync('assets')
    .filter(
      (n) =>
        /\.(jpg|png|webp)$/.test(n) &&
        !['leafy_grass.jpg', 'grove.png', 'approach.jpg', 'height.png'].includes(n),
    )
    .map((n) => [
      n,
      'data:image/' +
        (n.endsWith('png') ? 'png' : n.endsWith('webp') ? 'webp' : 'jpeg') +
        ';base64,' +
        fs.readFileSync('assets/' + n).toString('base64'),
    ]),
)
embedded['height.png'] = survey(undefined, true)
const stops = Array.from(
  { length: 41 },
  (_, i) =>
    'data:image/webp;base64,' + fs.readFileSync('assets/landmarks/' + i + '.webp').toString('base64'),
)
const mail = Array.from(
  { length: 5 },
  (_, i) =>
    'data:image/jpeg;base64,' + fs.readFileSync('assets/postcards/' + i + '.jpg').toString('base64'),
)
const broadcast = fs.readFileSync('assets/habitat.webm').toString('base64')
const upholstered = archive('furnishings')
const hides = archive('deer')
const forest = archive('woodland')
const props = archive('props')
const rigging = archive('rigging')
const trees = archive('trees')
const score = fs.readFileSync('assets/acre.mp3').toString('base64')
const market = archive('market')
const clothes = archive('wardrobe')
const head = archive('heads')
const credits = ['CREDITS.md', 'THREE-LICENSE.txt', 'FFLATE-LICENSE.txt']
  .map((n) => fs.readFileSync(n, 'utf8'))
  .join('\n')
const template = fs.readFileSync('src/index.html', 'utf8')
for (const token of [
  '<!--GAME-->',
  '<!--DAYS-->',
  '<!--ROADBOOK-->',
  '/*ROADBOOK*/',
  '<!--ROADCUE-->',
  '/*DAYS*/',
  '/*CIVICMAP*/',
  '<!--HANDBOOK-->',
  '<!--LETTERS-->',
  '<!--PASS-->',
  '/*PASS*/',
  '<!--STUDIO-->',
  '/*HANDBOOK*/',
  '/*POSTCARD*/',
  '/*VIEWFINDER*/',
  '<!--MATINEE-->',
  '/*MATINEE*/',
  '<!--ARRIVAL-->',
  '/*ARRIVAL*/',
]) {
  if (template.split(token).length !== 2) throw Error('Expected one template marker ' + token)
}
const shell = template
  .replace('<!--PASS-->', () => fs.readFileSync('src/borough/lakeside/card.html', 'utf8'))
  .replace('/*PASS*/', () => fs.readFileSync('src/borough/lakeside/card.css', 'utf8'))
  .replace(
    '<!--HANDBOOK-->',
    () =>
      fs.readFileSync('src/handbook.html', 'utf8') +
      '\n' +
      fs.readFileSync('src/weekend/desk.html', 'utf8'),
  )
  .replace(
    '/*HANDBOOK*/',
    () =>
      fs.readFileSync('src/handbook.css', 'utf8') + '\n' + fs.readFileSync('src/weekend/desk.css', 'utf8'),
  )
  .replace('<!--YARD-->', () => fs.readFileSync('src/bell/yard/panel.html', 'utf8'))
  .replace('/*PASTIME*/', () =>
    [
      'pastime',
      'regatta',
      'relay',
      'shootout',
      'warwick',
      'set',
      'botanical',
      '../../hounds/play',
      '../../nocturne/organ',
      '../../peach/ribbons',
      '../../peach/targets',
      '../../cays/marine',
      '../../cays/timetable',
      '../../cays/flowerShop',
    ]
      .map((key) => fs.readFileSync('src/borough/gardens/' + key + '.css', 'utf8'))
      .join('\n'),
  )
  .replace('/*YARD*/', () => fs.readFileSync('src/bell/yard/panel.css', 'utf8'))
  .replace('<!--DUET-->', () => fs.readFileSync('src/bell/song/duet.html', 'utf8'))
  .replace('/*DUET*/', () => fs.readFileSync('src/bell/song/duet.css', 'utf8'))
  .replace(
    '<!--DAYS-->',
    () =>
      fs.readFileSync('src/borough/guides/days.html', 'utf8') +
      '\n' +
      fs.readFileSync('src/borough/signshop/proofs.html', 'utf8'),
  )
  .replace('<!--ROADBOOK-->', () => fs.readFileSync('src/parkway/book.html', 'utf8'))
  .replace('<!--ROADCUE-->', () => fs.readFileSync('src/parkway/HUD.html', 'utf8'))
  .replace(
    '/*ROADBOOK*/',
    () =>
      fs.readFileSync('src/parkway/book.css', 'utf8') +
      '\n' +
      fs.readFileSync('src/parkway/club/paddock.css', 'utf8'),
  )
  .replace('/*CIVICMAP*/', () => fs.readFileSync('src/borough/guides/chart.css', 'utf8'))
  .replace('/*DAYS*/', () =>
    ['guides/days', 'signshop/proofs', 'signshop/cradle']
      .map((f) => fs.readFileSync('src/borough/' + f + '.css', 'utf8'))
      .join('\n'),
  )
  .replace('<!--SUPPER-->', () => fs.readFileSync('src/borough/gardens/table.html', 'utf8'))
  .replace('/*SUPPER*/', () => fs.readFileSync('src/borough/gardens/table.css', 'utf8'))
  .replace('<!--FOUND-->', () => fs.readFileSync('src/borough/stores/found.html', 'utf8'))
  .replace('/*FOUND*/', () => fs.readFileSync('src/borough/stores/found.css', 'utf8'))
  .replace('<!--LUCENT-->', () => fs.readFileSync('src/bell/lucent/club.html', 'utf8'))
  .replace('/*LUCENT*/', () => fs.readFileSync('src/bell/lucent/club.css', 'utf8'))
  .replace('<!--READING-->', () => fs.readFileSync('src/bell/market/reading.html', 'utf8'))
  .replace('/*READING*/', () => fs.readFileSync('src/bell/market/reading.css', 'utf8'))
  .replace('<!--LETTERS-->', () => fs.readFileSync('src/letters.html', 'utf8'))
  .replace('/*POSTCARD*/', () => fs.readFileSync('src/postcard.css', 'utf8'))
  .replace('<!--STUDIO-->', () => fs.readFileSync('src/studio.html', 'utf8'))
  .replace('/*VIEWFINDER*/', () => fs.readFileSync('src/viewfinder.css', 'utf8'))
  .replace('/*ARRIVAL*/', () => fs.readFileSync('src/arrival.css', 'utf8'))
  .replace('<!--MATINEE-->', () => fs.readFileSync('src/matinee.html', 'utf8'))
  .replace('/*MATINEE*/', () => fs.readFileSync('src/matinee.css', 'utf8'))
  .replace('<!--ARRIVAL-->', () => arrival)
const mainBundle = (
  symbols ? res.outputFiles.find((f) => f.path.endsWith('.js')) : res.outputFiles[0]
).text.replace(/<\/script/gi, '<\\/script')
const html = shell.replace(
  '<!--GAME-->',
  () =>
    '<script>/*\n' +
    credits +
    '*/\nconst files=' +
    JSON.stringify(embedded) +
    ';const landmarkData=' +
    JSON.stringify(stops) +
    ';const mailData=' +
    JSON.stringify(mail) +
    ';const channelData=' +
    JSON.stringify(broadcast) +
    ';const furnitureData=' +
    JSON.stringify(upholstered) +
    ';const houndData=' +
    JSON.stringify(archive('hounds')) +
    ';const hideData=' +
    JSON.stringify(hides) +
    ';const forestData=' +
    JSON.stringify(forest) +
    ';const riggingData=' +
    JSON.stringify(rigging) +
    ';const propData=' +
    JSON.stringify(props) +
    ';const treeData=' +
    JSON.stringify(trees) +
    ';const marketData=' +
    JSON.stringify(market) +
    ';const wardrobeData=' +
    JSON.stringify(clothes) +
    ';const castingData=' +
    JSON.stringify(archive('castings')) +
    ';const headData=' +
    JSON.stringify(head) +
    ';const courtData=' +
    JSON.stringify(fs.readFileSync('assets/court.mp3').toString('base64')) +
    ';const vinylData=' +
    JSON.stringify(fs.readFileSync('assets/turntable.mp3').toString('base64')) +
    ';const harpData=' +
    JSON.stringify(fs.readFileSync('assets/harp.mp3').toString('base64')) +
    ';const reelData=' +
    JSON.stringify(fs.readFileSync('assets/entry/reel.webp').toString('base64')) +
    ';const classicScoreData=' +
    JSON.stringify(score) +
    ';const scoreData=' +
    JSON.stringify(fs.readFileSync('assets/hours.mp3').toString('base64')) +
    ';const ambienceData=' +
    JSON.stringify(fs.readFileSync('assets/air.mp3').toString('base64')) +
    ';' +
    mainBundle +
    '</script>',
)
const out = process.env.MERIDIAN_BUILD || 'dist'
fs.mkdirSync(out, { recursive: true })
if (symbols) {
  // Keep profiling symbols out of the deliverable and serve only index.html.
  const i = html.lastIndexOf(mainBundle)
  if (i < 0) throw Error('Missing main bundle')
  const prefix = html.slice(0, i)
  const line = (prefix.match(/\n/g) || []).length
  const column = i - 1 - prefix.lastIndexOf('\n')
  const map = JSON.parse(res.outputFiles.find((f) => f.path.endsWith('.map')).text)
  fs.writeFileSync(out + '/symbols.json', JSON.stringify({ line, column, map }))
}
fs.writeFileSync(out + '/next.html', html)
fs.renameSync(out + '/next.html', out + '/index.html')
