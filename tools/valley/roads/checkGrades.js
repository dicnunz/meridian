import assert from 'node:assert/strict'
import { cubic, alongArc } from '../../../src/lanes/axis.js'
import { ground, floor as level } from '../../../src/land.js'
import { reset } from './division.js'
import { survey, prepareRibbon } from '../../../src/ribbon/survey.js'
const { abs, ceil, max, min, sqrt, floor } = Math
const net = reset()
prepareRibbon(net)
const lanes = survey().lanes.edges
const units = Number(process.argv[2]) || 0.48
assert(units > 0)
let total = 0
const result = {}
function observe(k, v) {
  const row = (result[k] ||= [])
  row.push(v)
}
for (const e of lanes) {
  let pos,
    prev = 0,
    g0,
    ym
  let pitch = 0,
    camber = 0,
    bend = 0,
    err = 0,
    ex = 0,
    start = 0,
    mid = 0,
    ret = 2e3
  let jump = 0,
    change = 0
  const p = {}
  for (const q of e.segments) {
    for (const r of e.segments) {
      if (r.at > q.at - 64) continue
      ret = min(ret, sqrt((q.x - r.x) ** 2 + (q.z - r.z) ** 2))
    }
    const n = ceil(q.length / units)
    for (let k = q.k ? 1 : 0; k <= n; k++) {
      const t = k / n,
        u = q.at + alongArc(q, t)
      cubic(q, t, 0, p)
      const { x, z, dx, dz, curve } = p
      const y = ground(x, z)
      const side = 2.16
      const yL = ground(x - side * dz, z + side * dx),
        yR = ground(x + side * dz, z - side * dx)
      const bank = (yL - yR) / 4.32
      total++
      camber = max(camber, abs(bank))
      const d = min(u, e.length - u)
      const discrepancy = abs(y - level(x, z))
      err = max(err, discrepancy)
      ex = max(ex, abs(y - (yL + yR) * 0.5))
      bend = max(bend, abs(curve))
      if (k || q.k) {
        const v = (y - ym) / (u - prev)
        const w = max(abs(v), abs(bank))
        if (d < 18) start = max(start, w)
        else mid = max(mid, w)
        pitch = max(pitch, abs(v))
        if (g0 != null) jump = max(jump, abs(v - g0))
        change = max(change, abs(pos - bank))
        g0 = v
      }
      prev = u
      ym = y
      pos = bank
    }
  }
  if (process.argv.includes('--strict')) {
    assert(pitch < 0.112 && camber < 0.084 && err < 0.001, 'Uneven lane ' + e.id)
  }
  for (const [k, v] of Object.entries({
    mm: e.length,
    pitch,
    camber,
    bend,
    err,
    ex,
    start,
    mid,
    ret,
    jump,
    change,
  }))
    observe(k, v)
}
console.log(total)
for (const [k, a] of Object.entries(result)) {
  a.sort((x, y) => x - y)
  console.log(
    k,
    [0, 0.025, 0.25, 0.5, 0.75, 0.9, 0.95, 0.99, 0.999, 1]
      .map((t) => +a[floor(t * (a.length - 1))].toFixed(4))
      .join(' '),
    a.filter((x) => x > 0.11).length,
  )
}
