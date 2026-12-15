import { Vector3, Matrix4, Frustum } from 'three'
import { penumbraMatrix, penumbra } from '../src/parkway/shade.js'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { setHeightMap, wrap, lane, Z, ground } from '../src/land.js'
import { traceMotorways } from '../src/parkway/corridors.js'
import { crossings } from '../src/parkway/crossings.js'
import { motorSurvey } from '../src/parkway/foundations.js'
import { barSection } from '../src/parkway/members.js'
import { swaths, widen } from '../src/parkway/swath.js'
import { emitDeck, extrude, emitWall } from '../src/parkway/crossSection.js'
import { sitPiers, emitPiers } from '../src/parkway/piers.js'
import { brace, emitFrames } from '../src/parkway/trestles.js'
import { sitLamps, emitPoles } from '../src/parkway/balustrade.js'
import { rig, emitRig } from '../src/parkway/spanworks.js'
import { regionOf } from '../src/parkway/swath.js'
import { setback, rightOfWay } from '../src/parkway/rightOfWay.js'
import { openInterval } from '../src/fences.js'

const { max, round, hypot, abs, ceil } = Math
setHeightMap(readFileSync(process.argv[2]))
const start = performance.now()
const net = motorSurvey(traceMotorways())
const mesh = swaths(net)
const { zones, groups } = mesh
sitPiers(net.columns)
const count = brace(net)
sitLamps(net)
const total = rig(net.roads)
widen(mesh)
rightOfWay(net)
console.log('Working drawings in', round(performance.now() - start), 'ms')
assert.equal(crossings.length, 25)
assert(net.columns.all.length >= 11500)
assert(count >= 2000)
assert(net.lightCount > 13500)
assert(total > 65000)
assert(groups.length > 500)
assert(zones.length > 4200)
assert(new Set(crossings.map((b) => b.name)).size === crossings.length)
let highest = 0
for (let b of net.columns.all) {
  const { x, y, z, r, dx, dz, u, separation } = b
  highest = max(highest, b.drop)
  assert(b.drop > 3)
  assert(abs(lane(x, z)) > 14)
  assert(abs(z - Math.round(z / Z) * Z) > 12)
  const foot = { x: x - dz * separation, z: z + dx * separation }
  assert(setback(foot.x, foot.z, 0.27, 3))
  assert(net.columns.near(foot.x, foot.z, b.floor, 0.1))
  assert(!net.columns.near(foot.x, foot.z, b.y, 1))
  if (r.closed) {
    assert(!net.columns.near(x, z, b.floor, 0.18))
    assert(separation > u)
  }
}
assert(highest > 459)
for (let c of crossings) {
  const pads = net.columns.all.filter((p) => p.landmark === c)
  assert.equal(pads.length, 4)
  const r = net.roads[c.route]
  assert(c.a > 0 && c.b < r.len)
  assert.equal(pads.filter((p) => p.shaft).length, c.style === 'bow' ? 0 : 2)
  for (let j of pads) assert.equal(j.r, r)
  for (let e of r.exits) assert(abs(e.s - c.s) > 0.5 * (c.b - c.a) + 735)
}
for (let r of net.lanes) {
  if (r.abutment) {
    const a = r.abutment
    const j = a.reverse ? r.n : 0
    assert(setback(r.x[j], r.z[j], 0.8, 1.35))
    const beyond = a.reverse ? -1 : 1
    for (let k = j; k !== a.cut; k += beyond) {
      const diff = r.y[k] - ground(r.x[k], r.z[k])
      assert(diff < 9.16)
    }
    assert(r.y[a.cut] - ground(r.x[a.cut], r.z[a.cut]) > 6.66)
    if (r.link.node.axis === 1) {
      const sign = r.dx[j] > 0 ? 1 : -1
      const dz = sign * beyond
      assert(openInterval(r.x[j] + 5.4 * dz, r.z[j] - 2, dz))
    }
  }
  for (let p of r.lamps) {
    const { s, x, y, z, height } = p
    const zone = regionOf(r, s)
    assert(zone.lamps.includes(p))
    assert(height > 6 && height < 11.4)
    assert(!net.lookup.read(x, z, y + height + 1.99, height - 0.33, 1.03))
  }
}
for (let shape = 0; shape < 4; shape++) {
  for (let g of [barSection(shape), extrude(shape)]) {
    const vertices = g.attributes.position.count
    assert.equal(vertices, g.attributes.normal.count)
    assert.equal(vertices, g.attributes.uv.count)
    assert(g.attributes.position.array.every(Number.isFinite))
    assert(g.index.array.every((i) => i < vertices))
  }
}
// Generate all full-detail members even though an individual player can
// never see more than a few hundred metres of these at once. Check the
// endpoints against the section and its enclosing broad-phase sphere.
function validate(fn, stride = 16) {
  let count = 0
  const sink = {
    array: new Float32Array(stride * 8192),
    at: 0,
    n: 0,
    reserve(n) {
      this.at = this.n * stride
      this.n += n
      assert(this.n * stride <= this.array.length)
      return this.array
    },
  }
  for (let g of groups) {
    for (let i = g.begin; i < g.end; i++) {
      let z = zones[i],
        b = z.bounds
      assert(hypot(g.east - b.east, g.north - b.north, g.z - b.z) + b.radius < g.radius + 0.077)
      sink.n = 0
      fn(z, sink)
      const buf = sink.array
      for (let j = 0; j < sink.n * stride; j += stride) {
        for (let q = 0; q < stride; q++) assert(Number.isFinite(buf[j + q]))
        for (let k of [j, j + 4]) {
          const x = buf[k],
            y = buf[k + 1],
            w = buf[k + 2]
          const rad = stride === 20 ? 0 : max(buf[k + 3], buf[j + 8], buf[j + 9])
          assert(hypot(wrap(x - b.x), y - b.y, w - b.z) + rad < b.radius)
        }
        if (stride === 20) {
          assert(buf[j + 7] > buf[j + 3])
          assert(buf[j + 12] >= z.r.width)
          assert(buf[j + 13] >= z.r.width)
          assert(buf[j + 18] === round(buf[j + 18]))
          assert(buf[j + 19] >= 0 && buf[j + 19] <= 4)
        }
      }
      count += sink.n
    }
  }
  return count
}
const deck = validate(emitDeck(1), 20)
assert.equal(deck, 82714)
const coarse = validate(emitDeck(58), 20)
assert(coarse < deck * 0.21)
const walls = validate(emitWall(), 20)
const bents = validate(emitFrames(0, emitPiers(0)))
assert.equal(validate(emitRig(0)), total)
const poles = validate(emitPoles(0))
assert(poles > 1180000)
let low = 0,
  lim = -1e6
const tmp = {}
for (let z of zones) {
  if (!z.rig) continue
  for (let a of z.rig)
    for (let i = 0; i < a.length; i += 16) {
      const x = a[i],
        y = a[i + 1],
        w = a[i + 2]
      const dx = a[i + 4] - x,
        dy = a[i + 5] - y,
        dz = a[i + 6] - w
      const n = ceil(hypot(dx, dy, dz) / 1.92)
      assert(n > 0)
      const upright = hypot(a[i + 10], a[i + 11]) > 0.99
      const rad = max(a[i + 3], a[i + 7], upright ? 0 : a[i + 8], upright ? 0 : a[i + 9])
      for (let k = 0; k <= n; k++) {
        const f = k / n
        const h = y + dy * f
        const q = net.lookup.read(x + dx * f, w + dz * f, h - 0.03, 6.13, rad + 0.35, tmp)
        if (!q) continue
        low++
        lim = max(lim, q.margin + rad)
      }
    }
}
assert(lim < 0.327)
console.log({
  lamps: net.lightCount,
  rigging: total,
  piers: net.columns.all.length,
  trestles: count,
  highest,
  deck,
  coarse,
  bents,
  walls,
  poles,
  accessChecks: low,
  encroachment: lim,
})

const projection = new Matrix4(),
  volume = new Frustum(),
  buffer = new Float32Array(65536 * 3)
let largest = 0
for (let { x, z } of [...net.junctions, ...net.interchanges]) {
  for (let direction of [
    [0.48, 0.36, 0.58],
    [0.07, 0.88, 0.47],
    [-0.77, 0.101, 0.17],
  ]) {
    const sun = new Vector3(...direction).normalize()
    const eye = { x, z, y: ground(x, z) + 65 }
    penumbraMatrix(eye, sun, eye, projection)
    volume.setFromProjectionMatrix(projection)
    const written = penumbra(mesh, eye, volume, buffer, sun)
    assert(written > 0 && written <= buffer.length)
    assert.equal(written % 18, 0)
    largest = max(largest, written)
  }
}
console.log('Largest valley silhouette', largest / 9, 'triangles')
