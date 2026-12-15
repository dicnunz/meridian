import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { C, X, Z, shift, wrap, setHeightMap, ground, urban } from '../src/land.js'
import { pillar } from '../src/viaduct.js'
import { garden } from '../src/parcels.js'
import { laneGrid } from '../src/parkway/grid.js'
import { across, branch, shoulder } from '../src/parkway/plans.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { pose, available } from '../src/parkway/tape.js'
setHeightMap(readFileSync(process.argv[2]))
const { hypot, abs, min, max, round } = Math
const took = performance.now()
const { roads, lanes, interchanges, links, junctions } = traceMotorways()
const { grid, read } = laneGrid(lanes)
console.log('Survey and index in', round(performance.now() - took), 'ms')
assert.equal(roads.length, 4)
assert.equal(links.length, 208)
assert.equal(junctions.length, 6)
assert.equal(interchanges.length, 40)
const byId = new Set(lanes.map((r) => r.id))
assert.equal(byId.size, lanes.length)
const close = (x, y, pad = 0.00001) => assert(abs(x - y) < pad, x + ' vs ' + y)
const skew = (a, b) => hypot(a.x - b.x, a.z - b.z, a.y - b.y)
let minGround = 999,
  minRadius = 1e6,
  peak = 0,
  contacts = 0
let minField = 999,
  head = 0,
  km = 0,
  spans = 0,
  curveError = 0,
  maxPitch = 0
for (let node of [...interchanges, ...junctions]) {
  assert.equal(node.links.length, node.links[0].kind === 'diamond' ? 4 : 8)
  assert(node.name)
}
for (let l of links) {
  for (let [e, u] of [
    [l.from, 0],
    [l.to, l.lane.len],
  ]) {
    if (!e) continue
    assert(e.exit)
    const a = pose(e.road, e.s, e.side * across),
      b = pose(l.lane, u)
    close(skew(a, b), 0)
    close(a.dx, e.side * b.dx)
    close(a.dz, e.side * b.dz)
    close(a.grade, e.side * b.grade, 0.0099)
    const f = e.wing
    assert(f.atStart === l || f.atStop === l)
    for (let v of [-branch, branch]) {
      const c = pose(e.road, e.s, e.side * (across + v)),
        d = pose(l.lane, u, v)
      close(skew(c, d), 0)
    }
    contacts++
  }
  if (l.kind === 'diamond') {
    assert(l.grade < 0.098)
    assert(l.accel < 0.0025)
    const r = l.lane
    for (let j = 0; j < 128; j++) {
      const q = l.from ? r.len - j : j
      for (let v of [-3, -1.5, 0, 1.5, 3]) {
        const p = pose(r, q, v)
        const gap = p.y - ground(p.x, p.z)
        assert(gap > -0.03, ['buried', l.node.name, j, v, gap].join(' '))
        if (j < 1) assert(gap < 0.17, [l.node.name, v, gap].join(' '))
        assert(!garden(p.x, p.z, 4))
        minField = min(minField, gap)
      }
    }
  }
}
for (let route of roads) {
  const i = route.n
  close(wrap(route.x[i] - route.x[0]), 0, 0.001)
  close(route.y[i], route.y[0])
  close(route.z[i], route.z[0])
  close(route.dx[i], route.dx[0])
  close(route.dz[i], route.dz[0])
  close(route.slope[i], route.slope[0])
  if (route.id !== 3) close(route.x[i] - route.x[0], C)
  console.log(route.course.name, route.len.toFixed(2), 'm', route.exits.length, 'junctions')
  for (let [j, e] of route.exits.entries()) {
    const prior = j ? route.exits[j - 1].s : route.exits.at(-1).s - route.len
    assert(e.s - prior > 1600)
    assert.equal(e.links.length, e.stack ? 8 : 4)
  }
  for (let f of route.bays) {
    assert(f.a < f.b)
    if (f.atStart) close(available(route, f.a, 0, f.side), shoulder + branch * 2)
    if (f.atStop) close(available(route, f.b - 1, 1, f.side), shoulder + branch * 2)
    if (f.type === 0) assert(f.atStart && f.atStop)
  }
}
let checks = 0,
  worst = 0
const scratch = {},
  tmp = {}
for (let r of lanes) {
  spans += r.n
  km += r.len
  for (let i = 0; i < r.n; i++) {
    const dist = r.s[i + 1] - r.s[i]
    assert(dist > 1 && dist < 10.1)
    const angle = hypot(r.dx[i] - r.dx[i + 1], r.dz[i] - r.dz[i + 1])
    const d = abs(r.y[i + 1] - r.y[i]) / dist
    maxPitch = max(d, maxPitch)
    assert(d < (r.closed ? 0.061 : 0.098))
    if (angle > 0.00001) minRadius = min(minRadius, dist / angle)
    peak = max(peak, r.y[i])
    const x = r.x[i],
      z = r.z[i]
    assert(!pillar(x, z, r.width + 8))
    if (r.closed) {
      const u = round((x - shift(z)) / X),
        v = round(z / Z)
      assert(abs(x - u * X) > 471 || abs(z - v * Z) > 382 || !urban(u, v))
    }
    for (let f of [0.031, 0.5, 0.872]) {
      const s = r.s[i] + dist * f
      for (let side of [-1, 0, 1]) {
        const v = side * (available(r, i, f, side) - 0.191)
        const p = pose(r, s, v, tmp),
          u = read(p.x, p.z, p.y + 0.108, 4.71, 0, scratch)
        assert.equal(u?.r.id, r.id, [r.id, i, side, s, v, u?.r.id].join(' '))
        worst = max(worst, abs(p.y - u.y), abs(v - u.v), abs(s - u.s))
        if (r.closed || r.link.kind !== 'diamond') {
          const clearance = p.y - max(0, ground(p.x, p.z))
          minGround = min(minGround, clearance)
          head = max(head, clearance)
        }
        const avg = r.y[i] * (1 - f) + r.y[i + 1] * f + p.bank * v
        curveError = max(curveError, abs(avg - p.y))
        checks++
      }
    }
  }
}
assert(worst < 0.000005)
assert(minGround > 17.9)
assert(km > 660000)
assert(minRadius > 73)
assert(peak < 720)
assert(curveError < 0.032)
console.log({
  checks,
  spans,
  contacts,
  cells: grid.size,
  km: km / 1000,
  peak,
  head,
  minGround,
  minRadius,
  minField,
  maxPitch,
  worst,
  curveError,
})
