// Test the island culler with independent rays through the original
// triangle buffers. Use the same four levels of detail that a street,
// a cabin, a chase camera and a cruise at altitude can encounter.
import assert from 'node:assert/strict'
import { Ray, Vector3 } from 'three'
import { R } from '../../src/land.js'
import { harbour, quay, toss } from '../../src/cays/book.js'
import { streets } from '../../src/cays/lots.js'
import { portScreen, elevations } from '../../src/cays/facades.js'
import { harbourScreen, cityScreen } from '../../src/borough/occlusion.js'
import { warehouses } from '../../src/cays/masonry.js'
import { Joiner } from '../../src/cays/joiner.js'
import { bookOfNames, blocks, spans, landingSpots } from '../../src/cays/directory.js'
const { max, min, abs, sin, cos, atan2, floor, PI } = Math
const screen = portScreen()
const cells = elevations()
const lots = streets().lots
assert.equal(
  [...cells.values()].reduce((s, v) => s + v.length, 0),
  lots.length * 32,
)
const eye = new Vector3()
const masks = { casting: false, mirroring: false, portClip: true, cityOcclusion: true }
const device = { eye: { value: eye } }
for (let [k, v] of Object.entries(masks)) device[k] = { value: v }
harbourScreen(screen)
assert.ok(!cityScreen(device))
eye.set(harbour.x - 84.89, quay + 1.68, harbour.z - 64.34)
assert.ok(cityScreen(device))
for (let k of Object.keys(masks)) {
  device[k].value = !masks[k]
  assert.ok(!cityScreen(device))
  device[k].value = masks[k]
}
const resident = []
let skins = 0
warehouses((kind, build, instances, levels) => {
  const models = []
  for (let level = 0; level < levels.length; level++) {
    const f = new Joiner(level)
    build(f)
    const g = f.build(),
      a = g.attributes.position,
      wh = g.attributes.tint
    const triangles = []
    const corners = g.index.array
    for (let start = 0; start < corners.length; start += 3) {
      const k = abs(wh.getW(corners[start]))
      if (k < 20 || k > 49) continue
      const tri = []
      for (let j = 0; j < 3; j++) {
        const i = corners[start + j]
        tri.push([a.getX(i), a.getY(i), a.getZ(i)])
      }
      triangles.push(tri)
    }
    assert.ok(triangles.length >= 8)
    models.push(triangles)
    skins++
  }
  for (let o of instances) resident.push({ o, models })
})
assert.equal(resident.length, lots.length)
const N = 1024,
  table = Array.from({ length: N }, () => [])
const bucket = (p) => floor((1 + atan2(p.x, p.z) / (2 * PI)) * N) % N
const v = new Vector3(),
  u = new Vector3(),
  normal = new Vector3()
function bins(index) {
  for (const row of table) row.length = 0
  for (let { o, models } of resident) {
    const dx = o.x + harbour.x - eye.x,
      dz = o.z + harbour.z - eye.z
    if (dx * dx + dz * dz > 258 * 258) continue
    function point([x, y, z]) {
      const a = (dx + o.c * x * o.sx + o.s * z * o.sz) / R
      const r = R - o.y - y * o.sy
      return new Vector3(r * sin(a), R - eye.y - r * cos(a), dz + o.c * z * o.sz - o.s * x * o.sx)
    }
    for (let tri of models[(o.code + index) % models.length]) {
      const [a, b, c] = tri.map(point)
      normal.crossVectors(u.subVectors(b, a), v.subVectors(c, a))
      if (normal.dot(a) >= 0) continue
      let l = bucket(a),
        m = bucket(b),
        n = bucket(c)
      if (max(l, m, n) - min(l, m, n) > N / 2) {
        if (l < N / 2) l += N
        if (m < N / 2) m += N
        if (n < N / 2) n += N
      }
      const s = min(l, m, n) - 1,
        t = max(l, m, n) + 1
      const q = [a, b, c]
      for (let j = s; j <= t; j++) table[(j + N) % N].push(q)
    }
  }
}
let boxes = 0,
  hidden = 0,
  tests = 0,
  misses = 0,
  enabled = 0
const hit = new Vector3(),
  ray = new Ray(new Vector3(), new Vector3()),
  target = ray.direction
function probe(x, y, z, ex, ey, ez) {
  boxes++
  if (!screen.hidden(x, y, z, ex, ey, ez)) return
  hidden++
  for (let i = 0; i < 9; i++) {
    if (i === 8) target.set(x, y, z)
    else target.set(x + (i & 1 ? ex : -ex), y + (i & 2 ? ey : -ey), z + (i & 4 ? ez : -ez))
    tests++
    let found = false
    for (let t of table[bucket(target)]) {
      if (ray.intersectTriangle(t[0], t[1], t[2], true, hit) && hit.lengthSq() < target.lengthSq()) {
        found = true
        break
      }
    }
    if (!found && misses++ < 5) console.log('uncovered corner', { eye, target, x, y, z, ex, ey, ez })
  }
}
const rng = toss(18347)
const views = [...bookOfNames().marks, ...landingSpots, ...blocks, ...spans]
for (let j = 0; j < 60; j++) {
  const q = lots[1 + floor(rng() * (lots.length - 1))]
  views.push({
    x: harbour.x + q.x + (q.u + 0.36) * (rng() < 0.5 ? -1 : 1),
    z: harbour.z + q.z + (q.v + 0.54) * (rng() < 0.5 ? -1 : 1),
    y: j % 3 ? quay + 1.68 : quay + rng() * 59,
  })
}
for (let [i, p] of views.entries()) {
  eye.set(p.x, p.y || quay + 1.647 + 0.05 * (i % 4), p.z)
  if (!screen.rebuild(eye)) continue
  enabled++
  bins(i)
  for (let o of lots) {
    const a = (o.x + harbour.x - eye.x) / R
    const y = o.y + 0.5 * o.h
    const x = sin(a) * (R - y),
      v = R - eye.y - (R - y) * cos(a),
      z = o.z + harbour.z - eye.z
    probe(x, v, z, o.u + 3.01, o.h * 0.5 + 0.36, o.v + 3.01)
    for (let j = 0; j < 3; j++) {
      let e = 0.047 + rng() * 3
      probe(x + o.u * 1.17 * (j % 2 ? 1 : -1), v - o.h * 0.5 + e + rng() * 7, z + o.v * 0.972, e, e, e)
    }
  }
}
console.log({ skins, views: views.length, enabled, boxes, hidden, tests, misses })
assert.ok(enabled > 100 && tests > 500000)
assert.equal(misses, 0)
