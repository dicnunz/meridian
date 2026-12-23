// Compare the actual drawn triangles with the wheel plane through the
// flare. Probe the independent chart clip on the main road, including
// just outside either shoulder where a turning tyre can leave the crown.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, floor, ground } from '../../../src/land.js'
import { serviceWay } from '../../../src/works/road.js'
import { sidingLift } from '../../../src/works/approach.js'
import { shoreline } from '../../../src/works/bounds.js'
import { Casting, stride } from '../../../src/works/casting.js'
import { M } from '../../../src/works/material.js'
import { surveyImage } from '../../encode.js'
const { min, max, abs, hypot } = Math
setHeightMap(process.env.SURVEY ? readFileSync(process.env.SURVEY) : surveyImage().rgba)
const { x: ox, y: oy, z: oz } = shoreline
const g = new Casting()
serviceWay(g)
const [{ data, indices }] = g.finish()
const samples = []
let contact = 0,
  low = 1,
  high = -1,
  edge = 0,
  lead = 10,
  draw = 0
const count = 18
for (let j = 0; j < indices.length; j += 3) {
  const at = indices[j] * stride
  if (data[at + 11] !== M.pitch.id || data[at + 7] * 2.25 > 15.2) continue
  draw++
  const a = Array.from(indices.slice(j, j + 3), (i) => data.subarray(i * stride, i * stride + 3))
  for (let u = 0; u <= count; u++)
    for (let v = 0; v <= count - u; v++) {
      const val = (k) => (u * a[0][k] + v * a[1][k] + (count - u - v) * a[2][k]) / count
      const x = val(0) + ox,
        z = val(2) + oz,
        y = val(1) + oy
      const delta = y - floor(x, z)
      low = min(low, delta)
      high = max(high, delta)
      if (u === count || v === count || u + v === 0) edge = max(edge, abs(delta))
      lead = min(lead, y - ground(x, z))
      samples.push(abs(delta))
    }
}
samples.sort((a, b) => a - b)
const split = 1e-6
let discontinuity = 0,
  maximum = 0,
  counted = 0,
  peak
for (let j = -840; j <= 840; j++) {
  const z = -25751.271 + j * 0.01
  const step = abs(floor(-39 + split, z) - floor(-39 - split, z))
  const chart = abs(floor(-21 + split, z) - floor(-21 - split, z))
  discontinuity = max(step, chart, discontinuity)
  const h = 0.0175
  for (let i = 0; i <= 364; i++) {
    const x = -39.4 + h * i
    const a = sidingLift(x, z)
    const spread = hypot(a - sidingLift(x - h, z), a - sidingLift(x, z - h)) / h
    if (spread > maximum) {
      maximum = spread
      peak = [x, z]
    }
    if (a > 0) contact++
    counted++
  }
}
console.log({
  triangles: draw,
  samples: samples.length,
  low,
  high,
  edge,
  p95: samples[Math.floor(samples.length * 0.95)],
  lead,
  discontinuity,
  contact,
  maximum,
  peak,
  counted,
})
if (!process.argv.includes('--probe')) {
  assert(samples.length > 12000 && contact > 120000)
  assert(discontinuity < 0.00001)
  assert(maximum < 0.13 && lead > 0.02)
  assert(samples.at(-1) < 0.008 && edge < 0.0015)
}
