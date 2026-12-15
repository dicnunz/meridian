import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
const [dir = 'qa/rallyCovers'] = process.argv.slice(2)
const dim = '736x414'
const take = Array.from({ length: 10 }, (_, i) => 'card' + i)
take[9] = 'chord9'
const frames = take.flatMap((label) => [
  '(',
  join(dir, label + '.jpg'),
  '-resize',
  dim + '^',
  '-gravity',
  'center',
  '-extent',
  dim,
  ')',
])
const data = execFileSync(
  'montage',
  [
    ...frames,
    '-background',
    '#14272a',
    '-tile',
    '5x2',
    '-geometry',
    dim + '+0+0',
    '-quality',
    '86',
    'webp:-',
  ],
  { maxBuffer: 8e6 },
)
writeFileSync('assets/trials.webp', data)
console.log(data.length, 'bytes in trial plate')
