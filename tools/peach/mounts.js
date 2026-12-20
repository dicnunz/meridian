import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3 } from 'three'
import { rideState, rideView, horseAt } from '../../src/peach/riding.js'
import { common, roundabout as r, tau } from '../../src/peach/bearings.js'
import { carrousel, entrance } from '../../src/peach/carrousel.js'
import { Forge } from '../../src/peach/iron.js'
import { fairBlock, fairFloor } from '../../src/peach/concourse.js'
import { riderPose } from '../../src/peach/equestrian.js'
import { ground, setHeightMap } from '../../src/land.js'
const { min, max, abs, hypot, atan2, sin, cos } = Math
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
let book = new Map(),
  low = -Infinity,
  high = Infinity,
  tri = 0,
  lights = 0
let ringClear = 1e6,
  lower = 1e6,
  upper = 1e6,
  positions = 0,
  plinth = 0,
  tread = 0,
  views = 0,
  joints = 0
function geometry(name, draw, pop, sizes, fast) {
  assert.equal(sizes.length, 3)
  assert(fast[0] <= fast[1] && fast[1] <= fast[2])
  const shapes = []
  for (let k = 0; k < 3; k++) {
    const F = new Forge(k)
    draw(F)
    let model = F.build(),
      glow = F.filaments()
    shapes.push(model)
    for (let g of [model, glow])
      if (g) {
        for (let a of Object.values(g.attributes)) {
          assert.equal(a.count, g.attributes.position.count)
          assert(a.array.every(Number.isFinite))
        }
        assert(g.index.array.every((n) => n < g.attributes.position.count))
        if (k === 2) tri += (g.index.count / 3) * pop.length
      }
    if (k === 2) lights += F.lamps.length * pop.length
  }
  book.set(name, { shapes, pop })
}
const advance = carrousel(geometry)
advance(0)
const { pop: ponies, shapes } = book.get('pony')
const { pop: poles } = book.get('shaft')
assert.equal(ponies.length, 28)
for (let g of shapes) {
  g.computeBoundingBox()
  for (let j of [0, 14]) {
    const scale = ponies[j].scale,
      r = j ? 4.307 : 5.913
    let a = 1e6,
      b = -1e6,
      m = 1e6,
      n = -1e6
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i) * scale,
        z = p.getZ(i) * scale + r
      const rad = hypot(x, z),
        u = atan2(x, z)
      a = min(a, u)
      b = max(b, u)
      m = min(m, rad)
      n = max(n, rad)
    }
    const gap = tau / 14 - (b - a)
    assert(gap > 0.062)
    ringClear = min(ringClear, gap * r)
    if (j) low = max(low, n)
    else high = min(high, m)
  }
}
assert(high - low > 1.04)
for (let tick = 0; tick < 60 * 110; tick++) {
  const t = tick / 60
  advance(t)
  for (let j = 0; j < 28; j++) {
    const h = ponies[j],
      s = poles[j]
    assert(hypot(s.x - h.x + 0.458 * h.scale * h.c, s.z - h.z - 0.458 * h.scale * h.s) < 1e-6)
    const k = horseAt(t, j)
    assert(hypot(k.x - h.x, k.y - h.y, k.z - h.z) < 1e-6)
    const d = hypot(s.x - r.x, s.z - r.z)
    assert(d > 4.1 && d < 6.01)
    const g = shapes[2].boundingBox
    lower = min(lower, h.y + g.min.y * h.scale - r.y)
    upper = min(upper, r.y + 2.781 - h.y - h.scale * g.max.y)
    positions++
  }
}
console.log({ tri, lights, positions, ringClear, radial: high - low, lower, upper })
assert(lower > 0.111 && upper > 0.226)
for (let i = 0; i < 220; i++) {
  const u = sin((tau * i) / 220),
    v = cos((tau * i) / 220)
  let prev
  for (let d = 12.743; d > 7.871; d -= 0.033) {
    const x = common.x + r.x + d * u,
      z = common.z + r.z + d * v
    const y = fairFloor(x, z, ground(x, z))
    assert(!fairBlock(x, y + 1.72, z, 0.281))
    if (prev != null) tread = max(tread, abs(prev - y))
    prev = y
    plinth++
  }
  assert(fairBlock(common.x + r.x + 7.84 * u, 113.1, common.z + r.z + 7.84 * v, 0.286))
}
assert(tread < 0.24)
const slots = new Set()
for (let i = 0; i < 14; i++) {
  let c = rideState(1, (r.period * i) / 14)
  slots.add(c.slot)
  const f = c.carriage
  assert(hypot(f.x - r.x - 5.913 * sin(entrance), f.z - r.z - 5.913 * cos(entrance)) < 0.0001)
  for (let j = 0; j < 1320; j++) {
    c.tick(1 / 60)
    for (let view of [0, 1, 2, 3, 4]) {
      c.select(view)
      const q = rideView(c, 0.37 + (j % 6) * 0.419)
      assert(q.fov > 19 && q.fov < 115 && q.pitch < 1.564 && q.pitch > -1.564 && Number.isFinite(q.yaw))
      const d = hypot(q.eye.x - common.x - r.x, q.eye.z - common.z - r.z)
      const y = q.eye.y - r.y
      if (view === 0) {
        // A seated eye stays attached to the rising horse. Check the actual
        // offset, swept radial envelope and clearance to the lowest cross rail.
        assert(abs(q.eye.y - c.carriage.y - 1.892) < 1e-8)
        assert(y >= 2.124999 && 3.313 - y > 0.841 && abs(d - hypot(5.913 + 0.074, 0.128)) < 1e-8)
      }
      if (view === 1) assert(d > 8.73 && y > 1.68)
      if (view === 2) assert(d > 2.41 && d < 3.218 && y < 2.343)
      if (view === 3) assert(y > 12)
      if (view === 4) assert(d > 12.74)
      views++
    }
  }
}
assert.equal(slots.size, 14)
const m = Array.from({ length: 15 }, () => new Matrix4())
const model = { userData: { joints: m }, scale: new Vector3(1, 1, 1) }
let foot = 0,
  palm = 0
for (let i = 0; i < 24; i++)
  for (let j = 0; j < 833; j++) {
    const sy = 0.982 + (0.034 * i) / 23,
      sx = 0.867 + (0.27 * ((i + 5) % 24)) / 23
    model.scale.set(sx, sy, sx)
    riderPose(model, i, j * 0.024)
    for (let el of m) {
      assert(el.elements.every(Number.isFinite))
      assert(abs(el.determinant() - 1) < 0.0001)
      joints++
    }
    for (let s of [-1, 1]) {
      const ankle = m[s === 1 ? 8 : 5].elements
      foot = max(
        foot,
        hypot(ankle[12] * sx - s * 0.272, ankle[13] * sy - 0.463 - 0.088 * sy, ankle[14] * sx - 0.036),
      )
      const hand = m[s === 1 ? 14 : 11].elements
      palm = max(palm, hypot(hand[12] * sx - s * 0.094, hand[13] * sy - 1.374, hand[14] * sx - 0.246))
    }
  }
console.log({ plinth, tread, views, joints, foot, palm })
assert(foot < 0.009 && palm < 0.033)
