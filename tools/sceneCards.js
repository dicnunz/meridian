// Rendered gameplay, one optical sample per cut. Regenerate after
// recording by passing the render directory, e.g. node tools/sceneCards.js qa/opal
import fs from 'node:fs'
import { execFileSync } from 'node:child_process'
import { scenes } from '../src/hours.js'
const base = process.argv[2]
const frames = [
  76, 76, 38, 114, 38, 76, 76, 114, 76, 38, 38, 76, 114, 76, 38, 114, 76, 76, 76, 76, 114, 38, 76, 76, 38,
]
const stem = (j) => String(j).padStart(2, '0')
const inputs = scenes.map((_, j) => {
  if (base) return base + '/' + stem(j) + '-' + frames[j] + '.jpg'
  for (let i = 4; i > 0; i--) {
    const name = 'qa/hScout' + i + '/' + stem(j) + '-'
    if (fs.existsSync(name + '0.jpg')) {
      const n = [0, 2, 5, 3, 3][i]
      const index = Math.round((frames[j] * n) / 149)
      return name + index + '.jpg'
    }
  }
  throw Error('Missing ' + stem(j))
})
for (let f of inputs) if (!fs.existsSync(f)) throw Error('Missing ' + f)
execFileSync('montage', [
  ...inputs,
  '-geometry',
  '320x180!+0+0',
  '-tile',
  '5x5',
  '-quality',
  '83',
  'assets/entry/reel.webp',
])
