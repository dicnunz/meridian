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
  else hallSurvey(dir, method !== 'bake')
}
