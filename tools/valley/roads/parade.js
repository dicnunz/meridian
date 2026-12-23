// Check addresses across both copies of the seam, heading, street
// clearance, planting, party walls, existing shops and neighbouring eaves.
import { surveyImage } from '../../encode.js'
import { parade, arcadeAt } from '../../../src/downtown/parade.js'
import { civicShop } from '../../../src/downtown/depots.js'
import { C, shift, ground, wrap, setHeightMap, roadGap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { apart, point, frontWall } from '../../../src/counties/lots.js'
import { suburbs, roadEdges } from '../../../src/counties/form.js'
import { doorway, pigments } from '../../../src/counties/shell.js'
import { run, steps } from '../../../src/counties/stairs.js'
import { Batch, contact } from '../../../src/batch.js'
import { counterPlan } from '../../../src/downtown/display/plan.js'
import assert from 'node:assert/strict'
const { abs, max, min } = Math
setHeightMap(surveyImage().rgba)
const towns = streets().nodes.filter((n) => n && n.flags & 1)
const numbers = new Set(),
  business = new Set(),
  traits = new Set()
let all = 0,
  empty = 0,
  checks = 0,
  wraps = 0
let closest = 120,
  width = 60,
  dist = 100,
  tip = 100,
  climb = 0,
  totalTreads = 0,
  lowest = 10,
  highest = 0,
  nearest = 100,
  maxRun = 0,
  flights = 0,
  kerb = 100
const errors = {},
  samples = {}
const note = (key, q, ...values) => {
  errors[key] = (errors[key] || 0) + 1
  if (!samples[key] || samples[key].length < 2) (samples[key] ??= []).push([q.i, q.j, ...values])
}
for (const q of towns) {
  const { i, j } = q,
    m = parade(i, j),
    plan = suburbs(i, j)
  const shops = []
  for (let k = -3; k <= 3; k++)
    if (k)
      for (const s of [-1, 1])
        for (const axis of [0, 1]) {
          const old = civicShop(i, j, s, k, axis)
          if (old) shops.push(old)
        }
  if (!m.plots.length) empty++
  for (const [index, p] of m.plots.entries()) {
    width = min(p.w, width)
    all++
    const { x, z, a, b } = p
    const key = ((p.axis ? 1 : 0) * 2 + (p.side > 0)) * 12 + (p.k < 0 ? p.k + 6 : p.k + 5)
    assert(p.id >= 4 * key && p.id < 4 * key + 4)
    if (p.tenant) {
      const id = counterPlan(p.tenant)
      if (traits.has(id)) note('stock', q, p.tenant)
      traits.add(id)
      assert(!numbers.has(p.tenant.serial))
      numbers.add(p.tenant.serial)
      if (business.has(p.tenant.name)) note('repeat', q, p.tenant)
      business.add(p.tenant.name)
    }
    const entry = doorway(p, pigments(p))
    const { z: lip, top, w: widthOfStep, lift, count, tread } = run(p, entry)
    const end = point(p, entry, lip)
    const step = p.y + top - ground(end.x, end.z) - 0.034
    climb = max(climb, step)
    const B = new Batch()
    B.origin(p.x, p.y, p.z, Math.atan2(b, a))
    steps(B, p, entry, false)
    if (count) flights++
    if (
      !Number.isFinite(step) ||
      step <= 0 ||
      lift > 0.213 ||
      lift < 0.04 ||
      tread < 0.232 ||
      widthOfStep < 1.56
    )
      note('rise', q, p.id, step, lift, tread)
    lowest = min(lowest, lift)
    highest = max(highest, lift)
    totalTreads += count
    maxRun = max(maxRun, count)
    for (let k = 0; k <= count; k++) {
      const e = point(p, entry, lip + k * tread)
      const rise = p.y + top - k * lift - ground(e.x, e.z) - 0.034
      const clearance = roadGap(e.x, e.z)
      if (clearance < 9.18) note('pedestrian', q, p.id, clearance, k)
      nearest = min(nearest, clearance)
      if (rise <= 0) note('buried', q, p.id, rise, k)
      if (k === count && abs(rise - lift) > 0.001) note('foot', q, p.id, k, rise, lift)
      if (!k) continue
      const middle = point(p, entry, lip + (k - 0.5) * tread)
      const slab = B.bounds[k - 1]
      if (
        !slab ||
        abs(slab[1] + slab[4] - p.y - top + k * lift) > 0.001 ||
        !contact(slab, middle.x, middle.z)
      )
        note('tread', q, p.id, k)
    }
    for (let k = 0; k < index; k++) {
      const d = apart(p, m.plots[k])
      closest = min(closest, d)
      if (d < 0.934) note('gap', q, p.id, m.plots[k].id, d)
    }
    for (const s of shops) {
      const d = apart(p, s)
      tip = min(tip, d)
      if (d < 1.056) note('existing', q, d, p.id, [s.x, s.z])
    }
    for (const u of [-0.5, -0.21, 0, 0.21, 0.5])
      for (const v of [-0.5, -0.25, 0, 0.25, 0.5]) {
        const e = point(p, p.w * u, p.d * v)
        const r = roadGap(e.x, e.z)
        dist = min(dist, r)
        if (r < 10.6) note('road', q, p.id, r)
        const s = e.x - m.x - shift(e.z),
          t = e.z - m.z
        if (plan) {
          const d = roadEdges(plan, s, t)
          kerb = min(kerb, d)
          if (d < 5.06) note('ring', q, p.id, d)
        }
        if (arcadeAt(e.x, e.z, 0.013) !== p) note('contact', q, p.id, u, v, e)
        if (process.env.CONTACT && !frontWall(e.x, p.y + 1.3, e.z, 0.013)) note('through', q, p.id, u, v, e)
        checks++
      }
    if (abs(x) > C * 0.5 + 10) {
      const copy = arcadeAt(wrap(x), z, 0.0)
      wraps++
      if (copy?.id !== p.id || copy?.seed !== p.seed) note('seam', q, p.id, copy?.id)
    }
  }
}
const results = {
  towns: towns.length,
  empty,
  all,
  names: business.size,
  stocks: traits.size,
  checks,
  wraps,
  width,
  closest,
  tip,
  climb,
  flights,
  totalTreads,
  lowest,
  highest,
  nearest,
  maxRun,
  dist,
  kerb,
  errors,
  samples,
}
console.log(JSON.stringify(results, null, 2))
assert.deepEqual(errors, {})
