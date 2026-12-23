import { shell as gameShell } from './tools/valley/shell.js'
import { survey, archive, rawPacket } from './tools/encode.js'
import { build } from 'esbuild'
import fs from 'node:fs'
const workshop = await build({
  entryPoints: ['src/workshop.js'],
  // The district client receives a single survey with its heightfield.
  // Keep the other workers small and omit a second copy from the page.
  plugins:[{
    name:'district-survey',
    setup(b){
      b.onLoad({filter:/\/roads\/table\.js$/},()=>({contents:'export const roadPacket=null'}))
      b.onLoad({filter:/\/lanes\/permits\.js$/},()=>({contents:'export const permits=null'}))
      b.onLoad({filter:/\/lanes\/table\.js$/},()=>({contents:'export const lanePacket=null'}))
      b.onLoad({filter:/\/ribbon\/table\.js$/},()=>({contents:'export const ribbonPacket=null'}))
    },
  }],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  target: 'es2020',
})
const ignition = await build({
  entryPoints: ['src/motors/ignition.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const outdoors = await build({
  entryPoints: ['src/valley/audio/make.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const squall = await build({
  entryPoints: ['src/valley/squall.js'],
  bundle: true,
  write: false,
  minify: true,
  target: 'es2020',
})
const symbols = !!process.env.MERIDIAN_SYMBOLS
const res = await build({
  ...(symbols ? { sourcemap: 'external', sourcesContent: false, outfile: 'meridian.js' } : {}),
  // Five independent clients share the identical worker. Keep a single
  // copy in the offline page even when several workers run concurrently.
  banner: {
    js: 'const WORKSHOP_SOURCE=' + JSON.stringify(workshop.outputFiles[0].text)
      + ',SQUALL_SOURCE=' + JSON.stringify(squall.outputFiles[0].text)
      + ',IGNITION_SOURCE=' + JSON.stringify(ignition.outputFiles[0].text)
      + ',OUTDOOR_SOURCE=' + JSON.stringify(outdoors.outputFiles[0].text) + ';',
  },
  plugins: process.env.MERIDIAN_DRILL === '1'
    ? [(await import('./tools/valley/calibrate.js')).calibrate()]
    : process.env.MERIDIAN_PROFILE ? [(await import('./tools/instrument.js')).instrument()] : [],
  entryPoints: ['src/main.js'],
  bundle: true,
  write: false,
  minify: true,
  legalComments: 'inline',
  metafile: true,
  target: 'es2020',
})
// Keep the superseded guide sheets available for the archive build.
// The current game has no handbook, trip planner or itinerary cards.
// A restored owner module brings its images with it automatically.
const references = Object.values(res.metafile.outputs).find((entry) => entry.entryPoint === 'src/main.js').inputs
const optional = new Map([
  ['weekend.webp', 'src/ui.js'],
  ['roomCards.webp', 'src/borough/suites/directory.js'],
  ['outingCards.webp', 'src/borough/guides/days.js'],
  ...['bridges', 'journeys', 'trials'].map((key) => [key + '.webp', 'src/parkway/plates.js']),
])
const embedded = Object.fromEntries(
  fs
    .readdirSync('assets')
    .filter(
      (n) =>
        /\.(jpg|png|webp)$/.test(n) &&
        (!optional.has(n) || optional.get(n) in references) &&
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
const broadcast = fs.readFileSync('assets/habitat.webm').toString('base64')
const upholstered = archive('furnishings')
const hides = [...archive('deer'), rawPacket('fallow.bin')]
const forest = archive('woodland')
const props = archive('props')
const rigging = archive('rigging')
const trees = archive('trees')
const market = archive('market')
const clothes = archive('wardrobe')
clothes.push(rawPacket('thread.bin'),rawPacket('oilskin.bin'))
const head = archive('heads')
head.push(rawPacket('portraits.bin'), rawPacket('grooms.bin'))
const credits = ['CREDITS.md', 'THREE-LICENSE.txt', 'FFLATE-LICENSE.txt']
  .map((n) => fs.readFileSync(n, 'utf8'))
  .join('\n')
const shell = await gameShell()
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
    ';const channelData=' +
    JSON.stringify(broadcast) +
    ';const furnitureData=' +
    JSON.stringify(upholstered) +
    ';const houndData=' +
    JSON.stringify([...archive('hounds'), rawPacket('stifle.bin')]) +
    ';const hideData=' +
    JSON.stringify(hides) +
    ';const fleeceData=' +
    JSON.stringify(rawPacket('fleece.bin')) +
    ';const dairyData=' +
    JSON.stringify([...archive('dairy'), rawPacket('pastern.bin')]) +
    ';const forestData=' +
    JSON.stringify(forest) +
    ';const riggingData=' +
    JSON.stringify(rigging) +
    ';const palmShade=' +
    JSON.stringify(rawPacket('palm.bin')) +
    ';const marineData=' +
    JSON.stringify(rawPacket('marine.bin')) +
    ';const journalData=' +
    JSON.stringify(rawPacket('journal.bin')) +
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
    ';const coachLight=' +
    JSON.stringify(rawPacket('coach.bin')) +
    ';const cabinLight=' +
    JSON.stringify(rawPacket('cabin.bin')) +
    ';const headData=' +
    JSON.stringify(head) +
    ';const courtData=' +
    JSON.stringify(fs.readFileSync('assets/court.mp3').toString('base64')) +
    ';const vinylData=' +
    JSON.stringify(fs.readFileSync('assets/turntable.mp3').toString('base64')) +
    ';const harpData=' +
    JSON.stringify(fs.readFileSync('assets/harp.mp3').toString('base64')) +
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
