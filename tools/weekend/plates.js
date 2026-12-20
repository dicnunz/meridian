// Assemble captured frames in reading order. No text or borders
// in the photographs. The captions use the user's own browser fonts.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { strict as assert } from 'node:assert'
import { cards, count, sections } from '../../src/weekend/stops.js'

const [archive = 'qa', output = 'assets/weekend.webp'] = process.argv.slice(2)
const fields =
  `visitorCards/basil opal/04-76 visitorCards/engine visitorCards/victory summerB/sun weekPics0/orbit
opal/07-76 visitorCards/car0 visitorCards/glassaisle visitorCards/koi opal/19-76 visitorCards/booth
stems0/glass relic0/elevation weekPics0/red3 weekPics0/cycle2 weekPics0/blue3 weekPics0/coffee2
peachTowers/tower4 opal/14-76 opal/16-76 weekPics0/ring2 weekPics0/star2 opal/17-76
visitorCards/rig visitorCards/ivory visitorCards/eleven visitorCards/forehand visitorCards/craneway weekPics0/bat3
weekPics0/balloon2 weekPics0/plane winged3/bluePrint weekPics0/dive visitorCards/meadowgold opal/21-76`
    .trim()
    .split(/\s+/)
assert.equal(fields.length, cards.length)
const size = '768x432'
const list = fields.flatMap((id, n) => [
  '(',
  join(archive, id + '.jpg'),
  ...(cards[n].key === 'flowers' ? ['-gravity', 'center', '-crop', '89%x89%+0+0', '+repage'] : []),
  '-resize',
  size + '^',
  '-gravity',
  'center',
  '-extent',
  size,
  ')',
])
const sheet = execFileSync(
  'montage',
  [...list, '-tile', count + 'x' + sections.length, '-geometry', size + '+0+0', '-quality', '87', 'webp:-'],
  { maxBuffer: 14e6 },
)
writeFileSync(output, sheet)
console.log(fields.length, 'photographs', sheet.length, 'bytes')
