// Optional offline atlas packer. The rendered data is distributed
// with the game. Run the packer only to update the mapping inputs.
// Map source and terms at the end of CREDITS.md.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
const input = process.argv[2]
if (!input) throw Error('Supply the directory of unpacked 2k planet maps.')
const names = [
  'mercury',
  'venus_atmosphere',
  'earth_daymap',
  'mars',
  'jupiter',
  'saturn',
  'uranus',
  'neptune',
  'earth_clouds',
  'earth_nightmap',
  'venus_surface',
  'sun',
]
const s = 1024
execFileSync('magick', [
  'montage',
  ...names.map((n) => join(input, n + '.jpg')),
  '-tile',
  '3x4',
  '-geometry',
  s + 'x' + s / 2 + '+0+0',
  '-quality',
  '92',
  'assets/heliograph.webp',
])
writeFileSync('assets/milkyway.jpg', readFileSync(join(input, 'stars_milky_way.jpg')))
writeFileSync('assets/annulus.png', readFileSync(join(input, 'rings.png')))
