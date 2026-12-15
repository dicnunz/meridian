import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { spawnSync } from 'node:child_process'
import { guildModel, guildCharts, sheet } from '../../src/borough/suites/model.js'
import { L } from '../../src/borough/suites/craft.js'
import { lamps } from '../../src/borough/suites/shades.js'
import { writeScene } from './compile.js'
import { pack } from './pack.js'

function lighting() {
  return lamps.map(([x, y, z, r, p, c, d, strip = [0, 0, 0]]) => [
    x,
    y,
    z,
    r,
    ...c.map((x) => x * p),
    d,
    ...strip,
  ])
}
export function suiteSurvey(dir, preview = false) {
  const model = guildModel()
  const data = guildCharts(model, preview)
  const sums = model.map(({ b, kind }, i) => {
    const samples = data.rects.filter((a) => a.component === i)
    return [
      kind,
      b.p.length / 6,
      samples.reduce((a, b) => a + b.w * b.h, 0),
      samples.reduce((a, b) => a + (b.w > 0 ? b.W * b.H : 0), 0),
    ]
  })
  console.log(sums)
  console.log('Faces', data.rects.length, 'height', data.end, '/', sheet.h, 'samples', data.pixels)
  if (preview) return data
  mkdirSync(dir, { recursive: true })
  const stamp = writeScene(data, dir, lighting(), (r, b, buffer, n) => {
    if (buffer[n + 20] === 1) buffer[n + 22] = 3
    // Skip bulb diffusers and translucent linen shades. Keep the
    // outer cuff and stem so the lamps cast on the ceiling.
    if ([L.light, L.led, L.opal, L.cove, L.level, L.signal].includes(r.mat)) buffer[n + 21] = 1
    if (r.mat === L.portrait || r.mat === 122) buffer.set([0.341, 0.232, 0.146], n + 12)
    if (r.mat === L.panel) buffer.set([0.047, 0.102, 0.095], n + 12)
  })
  writeFileSync(
    join(dir, 'suite.json'),
    JSON.stringify({ stamp, sums, rows: data.end, samples: data.pixels }, null, 2) + '\n',
  )
  return stamp
}
if (process.argv[1]?.endsWith('/lighting/roomsAbove.js')) {
  const [task = 'test', dir = 'qa/suiteGI', asset] = process.argv.slice(2)
  if (task === 'pack') {
    pack(dir, asset || 'assets/suite.webp', { suite: sheet }, sheet.w, sheet.h, 96)
    const q = spawnSync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgb24',
      '-video_size',
      '1024x576',
      '-i',
      join(dir, 'lamps.rgb'),
      '-frames:v',
      '1',
      '-vcodec',
      'libwebp',
      '-compression_level',
      '6',
      '-quality',
      '98',
      process.argv[5] || 'assets/suiteField.webp',
    ])
    if (q.status !== 0) throw Error(q.stderr)
  } else suiteSurvey(dir, task !== 'bake')
}
