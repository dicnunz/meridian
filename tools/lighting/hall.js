import { exhibit, slice } from '../../src/bell/section/bearing.js'
import { pendants, stacks, reception } from '../../src/bell/salon.js'
import { hallPt, counters } from '../../src/bell/market/address.js'
import { spawnSync } from 'node:child_process'
import { building, charts, glassSheet } from '../../src/bell/model.js'
import { writeScene } from './compile.js'
import { pack } from './pack.js'
import { mkdirSync, writeFileSync } from 'node:fs'
import { Batch } from '../../src/batch.js'
import { C, M } from '../../src/bell/iron.js'
import { join } from 'node:path'

function lamps() {
  const warm = [1, 0.537, 0.179],
    pearl = [1, 0.752, 0.436],
    clear = [1, 0.881, 0.641],
    amber = [1, 0.388, 0.083]
  const list = []
  function bulb(x, y, z, r, e, colour = warm, down = 0.23, axis = [0, 0, 0]) {
    list.push([x, y, z, r, ...colour.map((c) => c * e), down, ...axis])
  }
  for (let k of [-1, 1]) {
    for (let j = -7; j <= 7; j += 2) bulb(k * 6.877, 12.782, j * 6, 0.346, 14.35, pearl, 0.83)
    for (let i = -2; i <= 2; i++) {
      bulb(-15 + i * 6 + 12, 3.399, 47.04 * k, 0.214, 1.61, warm)
    }
  }
  for (let j = -39; j < 42; j += 6) {
    for (let x of [17.92, 24.28]) bulb(x, 5.428, j, 0.178, 1.85, clear, 0.819, [0, 0, 2.31])
  }
  for (let k of [-1, 1]) for (let x of [10.561, 14.301]) bulb(x, 1.577, 32.014 * k, 0.192, 0.998, warm)
  const localBulb = (k, x, y, z, ...light) => {
    const [u, h, v] = hallPt(counters[k], x, y, z)
    bulb(u, h, v, ...light)
  }
  for (let k of [-1, 1]) {
    localBulb('orchard', k * 1.051, 2.363, 0.801, 0.104, 1.576, pearl, 0.461)
    localBulb('daily', k * 1.723, 2.54, 1.432, 0.14, 1.341, pearl, 0.462)
    localBulb('daily', k * 0.986, 2.18, 0.257, 0.102, 0.635, clear, 0.711)
    localBulb('mariner', k * 1.586, 2.379, 1.306, 0.109, 1.233, pearl, 0.419)
    localBulb('mariner', k * 1.586, 2.379, -1.306, 0.109, 1.113, pearl, 0.523)
    localBulb('sonata', k * 0.578, 1.352, 0.433, 0.093, 0.256, pearl, 0.482)
    for (let z of [-2.689, 1.814]) {
      for (let i = 0; i < 3; i++) {
        localBulb('luna', k * (0.68 + 1.291 * i), 2.878 + 0.053 * (i % 2), z, 0.178, 1.09, pearl, 0.614)
      }
    }
    for (let z of [-1.461, 1.811]) localBulb('luna', k * 3.853, 3.084, z, 0.181, 1.163, pearl, 0.683)
  }
  localBulb('daily', 0, 2.524, 1.397, 0.086, 0.74, amber, 0.162, [0.0, 0.0, 1.5])
  localBulb('mariner', 0, 2.673, 0.053, 0.149, 1.851, pearl, 0.619)
  localBulb('mariner', -0.527, 1.349, 0.941, 0.111, 0.312, clear, 0.699)
  for (let i = 0; i < 8; i++) {
    let a = i * Math.PI * 0.25
    bulb(
      8.061 + Math.sin(a) * 2.175,
      0.814,
      -0.279 + Math.cos(a) * 2.175,
      0.145,
      0.787,
      [0.617, 0.91, 1.04],
      0.124,
    )
  }
  for (let [x, h, z] of pendants) bulb(x, h - 0.069, z, 0.231, 4.713, pearl, 0.667)
  for (let j = -2; j <= 2; j++) {
    localBulb('annex', j * 2.057, 3.084, -0.448, 0.186, 1.571, pearl, 0.421)
    localBulb('annex', j * 1.587, 2.449, -1.893, 0.07, 0.18, clear, 0.817)
  }
  for (let k of [-1, 1]) {
    for (let j = -1; j <= 1; j++)
      localBulb('annex', k * 3.264 + j * 1.141, 2.371, 1.801, 0.096, 0.684, clear, 0.556)
    bulb(22.184, 8.354, 1.136 * k, 0.143, 0.781, warm, 0.389)
  }
  bulb(20.162, 7.597, 0.988, 0.089, 0.409, clear, 0.677)
  bulb(
    exhibit[0],
    exhibit[1] + slice.base,
    exhibit[2],
    0.046,
    0.311,
    [1, 0.788, 0.499],
    0.194,
    [0, 0, 1.533],
  )
  bulb(
    exhibit[0] - 0.5,
    exhibit[1] + 1.611,
    exhibit[2],
    0.15,
    0.44,
    [0.617, 0.901, 1.0],
    0.541,
    [0, 0, 1.404],
  )
  return list
}
function shadowCopy(data, b, placements) {
  // Preserve vertex and surface correspondence. Repetitions are
  // occluders only. Their local light comes from the probe field.
  const part = new Batch(false)
  const component = data.parts.length
  data.parts.push(part)
  for (const [x, y, z, angle = 0] of placements) {
    const co = Math.cos(angle),
      si = Math.sin(angle)
    for (let i = 0; i < b.p.length; i += 12) {
      const n = i / 12,
        m = b.c[n * 16 + 3]
      if ([5, 7, 66, 68, 69].includes(m)) continue
      const id = data.rects.length,
        k = part.p.length / 12
      for (let j = i; j < i + 12; j += 3)
        part.p.push(x + co * b.p[j] + si * b.p[j + 2], y + b.p[j + 1], z + co * b.p[j + 2] - si * b.p[j])
      for (let j = n * 16; j < n * 16 + 16; j++) part.c.push(b.c[j])
      data.rects.push({ id, n: k, mat: m, component, x: 0, y: 0, w: 0, h: 0 })
    }
  }
}
export function hallSurvey(dir, survey = false) {
  const rows = building(),
    data = charts(rows, survey)
  const sums = {}
  let triangles = 0,
    n = 0
  for (let row of rows) {
    let count = (row.b.i.length / 3) * (row.tag.repeat?.length || 1)
    triangles += count
    if (!row.tag.chart) continue
    const index = n++
    let use = 0
    for (let r of data.rects) if (r.component === index) use += r.w * r.h
    sums[row.tag.kind] = [count, use]
  }
  console.log(rows.length, 'parts', triangles, 'triangles', data.end, 'rows', data.pixels, 'samples')
  console.log(sums)
  if (survey) return
  for (let row of rows) {
    const t = row.tag
    if (t.chart || t.cast === false || t.glass || t.live || t.min) continue
    shadowCopy(data, row.b, t.repeat || [[0, 0, 0]])
  }
  mkdirSync(dir, { recursive: true })
  const stamp = writeScene(data, dir, lamps(), (r, b, stream, offset) => {
    if (r.mat === M.pave) stream[offset + 22] = 3
  })
  writeFileSync(
    join(dir, 'hall.json'),
    JSON.stringify({ stamp, triangles, sums, rows: data.end, pixels: data.pixels }, null, 2) + '\n',
  )
  return stamp
}
if (process.argv[1]?.endsWith('/lighting/hall.js')) {
  const [method = '', dir = 'qa/glass', asset = 'assets/atrium.webp'] = process.argv.slice(2)
  if (method === 'pack') pack(dir, asset, { glass: glassSheet })
  else if (method === 'volume') {
    const result = spawnSync('ffmpeg', [
      '-y',
      '-v',
      'error',
      '-f',
      'rawvideo',
      '-pixel_format',
      'rgb24',
      '-video_size',
      '1280x680',
      '-i',
      join(dir, 'lights.rgb'),
      '-frames:v',
      '1',
      '-vcodec',
      'libwebp',
      '-compression_level',
      '6',
      '-quality',
      '97',
      process.argv[4] || 'assets/hallField.webp',
    ])
    if (result.status !== 0) throw Error(result.stderr)
  } else hallSurvey(dir, method !== 'bake')
}
