// Rebuild the visitor's guide from live frames.
// Arguments are renders of outingViews.json, room suite and butterfly album.
import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { writeFileSync } from 'node:fs'
const [scenes, rooms, album, output = 'assets/outingCards.webp'] = process.argv.slice(2)
if (!scenes || !rooms || !album) throw Error('Pass directories for the three captures')
const photos = [
  'concourse',
  'car0',
  [rooms, 'sitting'],
  'glassaisle',
  'koi',
  'engine',
  'rig',
  'ivory',
  'eleven',
  'forehand',
  'volees',
  'craneway',
  'piano',
  'jam',
  'listener',
  'booth',
  'dailies',
  'books',
  [album, 'bluePrint'],
  'earth',
  'parcel',
  'bun',
  'light',
  'millhouse',
  'basil',
  'kite',
  'penny',
  'meadowgold',
  'victory',
  'selene',
].map((p) => {
  const [dir, name] = typeof p === 'string' ? [scenes, p] : p
  return path.join(dir, name + '.jpg')
})
const args = ['-background', '#15302c', '-tile', '6x5', '-geometry', '640x360+0+0', '-quality', '85']
const pairs = photos.flatMap((f) => [
  '(',
  f,
  '-resize',
  '640x360^',
  '-gravity',
  'center',
  '-extent',
  '640x360',
  ')',
])
const webp = execFileSync('montage', [...pairs, ...args, 'webp:-'], { maxBuffer: 10e6 })
writeFileSync(output, webp)
console.log(photos.length, 'cards ·', webp.length, 'bytes')
