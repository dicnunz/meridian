// Optional. The prepared prints are already in the source archive.
// These are resizing instructions for the engine captures used to set
// the printed book. They do not require network or the running game.
import { existsSync, mkdirSync, copyFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { locations } from '../lookouts/locations.js'
const dir = 'guide/plates/'
mkdirSync(dir, { recursive: true })
const images = {
  cover: 'opal/07-76',
  wheat: 'opal/00-76',
  farm: 'opal/01-76',
  road: 'opal/04-76',
  rails: 'opal/06-76',
  hall: 'opal/10-76',
  bell: 'opal/05-76',
  piano: 'opal/08-76',
  trains: 'opal/09-76',
  pond: 'opal/11-76',
  dog: 'opal/12-76',
  sunset: 'opal/13-76',
  circle: 'opal/14-76',
  fair: 'opal/15-76',
  mares: 'opal/16-76',
  comet: 'opal/17-76',
  night: 'opal/18-76',
  jazz: 'opal/19-76',
  arch: 'opal/20-76',
  wild: 'opal/21-76',
  drift: 'opal/22-76',
  pair: 'opal/23-76',
  home: 'opal/24-76',
  crane: 'cargoB/warehouse',
  lucent: 'mass/rose',
  tide: 'summerB/start',
  keys: 'playSky1/start0',
  sun: 'suns0/rise',
  evening: 'suns0/night',
  quay: 'summerB/stern',
  roof: 'crowdC/roof',
  arcade: 'crowdC/arch',
  florist: 'stems0/initial',
  bouquet: 'stems1/postcard.png',
  gift: 'stems0/gift',
  watch: 'relic0/anchor',
  lens: 'watch0/deck',
  log: 'watch0/watch-log',
  bus: 'boat1/clean',
  helm: 'boat1/channel',
  ring: 'tossA/print0.png',
  ticket: 'tossA/print1.png',
  player: 'jazz2/player',
  pat: 'fetchPolish1/pat',
  field: 'fetchPolish1/catch',
  guide: 'wkGame0/entry',
  grain: 'opal/02-76',
  signal: 'opal/03-76',
  flight: '@assets/entry/flight.webp',
  whalelight: 'visitorCards/victory',
  firecrest: 'weekPics0/red3',
  meadowgold: 'visitorCards/meadowgold',
  butterfly: 'winged3/bluePrint',
  lighthouse: 'relic0/elevation',
  hydrangea: 'stems0/glass',
}
const full = new Set(
  'cover wheat farm road bell rails hall dog circle fair night arch wild jazz pair drift home crane tide watch quay lens bus helm guide flight grain firecrest whalelight lighthouse hydrangea'.split(
    ' ',
  ),
)
for (const [name, path] of Object.entries(images)) {
  const src = path.startsWith('@')
    ? path.slice(1)
    : 'qa/' + path + (/\.(png|webp|jpg)$/.test(path) ? '' : '.jpg')
  const dest = dir + name + '.jpg'
  if (!existsSync(src)) throw Error(src)
  if (existsSync(dest) && !process.argv.includes('--refresh')) continue
  const width = name === 'cover' ? 1960 : full.has(name) ? 1450 : 946
  execFileSync('convert', [
    '-limit',
    'thread',
    '1',
    src,
    '-strip',
    '-sampling-factor',
    '4:4:4',
    '-resize',
    width + 'x>',
    '-quality',
    name === 'cover' ? '93' : '90',
    dest,
  ])
  console.log(src, dest)
}
for (const p of locations)
  copyFileSync('qa/plates360/' + p.slug + '-thumb.webp', dir + 'sphere-' + p.slug + '.webp')
