// Inspect the road after all ground, plot and water level adjustments.
// Probe in both wheel tracks, around culverts and across hand-made sites.
import { surveyImage } from '../../encode.js'
import { setHeightMap, raw, ground, floor } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { section } from '../../../src/roads/grade.js'
import { atStation, station, sample, angular } from '../../../src/roads/chain.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { abs, min, max, hypot, ceil } = Math
setHeightMap(surveyImage().rgba)
const { nodes, edges } = streets()
const failures = { side: [], up: [], off: [], turn: [] }
let count = 0,
  delta = 0,
  seam = 0,
  bank = 0,
  peak = 0,
  regular = 0,
  bump = 0,
  off = 0,
  over = 0
const width = Number(process.argv[2]) || 7.64
const taps = [-3.2, 0, 3.2]
const wheels = new Float64Array(3)
for (let e of edges) {
  const n = ceil(e.length / (e.f.fine ? 0.35 : width))
  let last = 0,
    prior = 0
  const marked = {}
  for (let [q, u] of [
    [e.a, e.lo],
    [e.b, e.hi],
  ]) {
    const p = atStation(e, u)
    const tilt = section(e, u, 0, 1) / hypot(1, sample(e, u, 1))
    delta = max(delta, abs(tilt - p.dx * q.ex - p.dz * q.ez))
    seam = max(seam, abs(section(e, u) - q.h))
  }
  for (let i = 0; i <= n; i++) {
    const s = (e.length * i) / n,
      u = station(e, s)
    const p = atStation(e, u)
    const site = (kind, v) => {
      if (!marked[kind] || marked[kind][0] < v) marked[kind] = [v, e.id, p.x, p.z, s]
    }
    const h = section(e, u)
    let y = 0
    const rate = abs(section(e, u, 0, 1)) / hypot(1, sample(e, u, 1))
    if (rate > 0.14) over += e.length / n
    for (let k = 0; k < 3; k++) {
      const offset = taps[k]
      const x = p.x - p.dz * offset,
        z = p.z + p.dx * offset
      const a = floor(x, z)
      if (k === 1) y = a
      if (!Number.isFinite(a)) throw Error('nonfinite ' + [e.id, x, z])
      const diff = abs(a - section(e, u, offset))
      if (diff > 0.11) site('off', diff)
      off = max(diff, off)
      if (i) {
        const grade = abs(a - wheels[k]) / (e.length / n)
        if (grade > 0.204) site('up', grade)
        peak = max(peak, grade)
        if (!e.f.fine) regular = max(regular, grade)
      }
      wheels[k] = a
      count++
    }
    const cant = abs(wheels[0] - wheels[2]) / 6.4
    bank = max(bank, cant)
    if (cant > 0.069) site('side', cant)
    const rise = (y - last) / (e.length / n)
    if (i > 1) {
      const bend = abs(rise - prior) / (e.length / n)
      if (bend > 0.012) site('turn', bend)
      bump = max(bump, bend)
    }
    last = y
    prior = rise
  }
  for (let k in marked) failures[k].push(marked[k])
}
const stats = { count, delta, seam, bank, peak, regular, bump, off, over }
for (let k in failures) failures[k].sort((a, b) => b[0] - a[0])
console.log(stats)
for (let [k, rows] of Object.entries(failures)) {
  console.log(
    k,
    rows.length,
    rows.slice(0, 4).map((q) => q.map((v) => +v.toFixed(4))),
  )
}
writeFileSync('qa/lab/surface.json', JSON.stringify({ stats, failures }, null, 1))
assert(delta < 0.0025 && seam < 0.008)
assert(bank < 0.069 && peak < 0.19 && regular < 0.147)
assert(off < 0.08)
if (process.argv.includes('--strict')) {
  assert(width <= 1.33)
  assert(over < 400)
  for (const rows of Object.values(failures)) assert.equal(rows.length, 0)
}
