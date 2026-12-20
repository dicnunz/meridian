import { sheet, waterlineChart } from '../../src/cays/edgewater.js'
import { Vector4 } from 'three'
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground } from '../../src/land.js'
import { quayWall, local, global, pier, harbour, islands, outlines, compass } from '../../src/cays/book.js'
import { marina, anchored, limitAt, mooringOffset } from '../../src/cays/moorings.js'
import { floatOn } from '../../src/cays/tide.js'
import { pilings, retainingWalls } from '../../src/cays/soundings.js'
import { rail, dryDock } from '../../src/cays/shipwright.js'
import { Joiner } from '../../src/cays/joiner.js'
import { overhead, submergedGround } from '../../src/seabed.js'
import { entryAt, returnPoint, dive, swim } from '../../src/dive.js'
import { skiffHull, berth } from '../../src/cays/skiff.js'
import { openWater, launch, sail, moor } from '../../src/sailing.js'
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const { min, max, hypot, abs, sin } = Math
const { groups, boats } = marina()
const posts = pilings(),
  nullDraw = { add() {} }
let peak = 0,
  waterline = 0,
  sub = 0,
  under = 0,
  recover = 0,
  moored = 0,
  surface = 0,
  diveSteps = 0,
  leeway = 0,
  gap = 1e3,
  hullGap = 1e3,
  low = 1e3
for (let x = -510; x <= 530; x += 11.35)
  for (let z = -851; z <= 767; z += 11.73) {
    const p = global(x, z)
    peak = max(peak, retainingWalls(p.x, p.z, nullDraw))
  }
assert(peak + 46 < 234)
for (let o of islands) {
  const verts = outlines(o)
  for (let i = 0; i < 8; i++) {
    const [u, v] = verts[i],
      [x, z] = verts[(i + 1) % 8]
    for (let j = 0; j < 80; j++) {
      const a = o.x + ((x - u) * (j + 0.5)) / 80 + u,
        b = o.z + ((z - v) * (j + 0.5)) / 80 + v
      assert(
        posts.some(
          (q) =>
            q.k === 5 &&
            abs((a - q.x) * q.s + (b - q.z) * q.c) < q.d + 0.001 &&
            abs((a - q.x) * q.c - (b - q.z) * q.s) < q.w + 0.001,
        ),
      )
      waterline++
    }
  }
}
let overlap = 0
for (let i = 0; i < boats.length; i++) {
  const o = boats[i]
  for (let j = 0; j < i; j++) {
    const other = boats[j]
    const d = max(abs(o.x - other.x) - o.w - other.w, abs(o.z - other.z) - o.d - other.d)
    hullGap = min(d, hullGap)
    if (d < 1) overlap++
  }
  const x = o.x + harbour.x,
    z = o.z + harbour.z,
    w = o.m.b * o.sx
  assert(local(x, z))
  assert.equal(anchored(x, z), o)
  assert(overhead(x, z))
  assert(!openWater(x, z))
  assert(!skiffHull(x, z, o.a))
  const [nx, nz] = compass[o.face]
  const wall = o.o
  const face = nx ? (nx > 0 ? wall.b : wall.a) : nz > 0 ? wall.e : wall.c
  assert(abs((nx ? o.x : o.z) - face - (nx || nz) * o.sx * mooringOffset(o.m)) < 0.00001)
  for (let j = -1; j <= 1; j += 0.0625)
    for (let s of [-1, 0, 1]) {
      const [u, , v] = rail(o.m, s, j)
      const a = x + o.sx * (u * o.c + v * o.s),
        b = z + o.sz * (-u * o.s + v * o.c)
      assert.equal(anchored(a, b), o)
      assert(!quayWall(a, b, 0.42) && !pier(a, b, 0.42))
      const margin = -ground(a, b) - o.sy * o.m.depth
      low = min(margin, low)
      assert(margin > 0.436, 'keel on bottom ' + [o.code, a, b, margin])
      sub++
    }
  const p = { x, y: -1.1, z, yaw: 0, pitch: 0.13, now: 0, v: 0, storm: 0.961 }
  const start = entryAt(p, true)
  if (start && hypot(start.x - x, start.z - z) < 0.061) {
    dive(p, start, -limitAt(x, z) - 0.439)
    assert(p.y <= limitAt(x, z) + 0.0001)
    for (let j = 0; j < 18; j++) {
      assert(!swim(p, 1 / 60, 0, 0, 1, true))
      assert(p.y <= limitAt(x, z) + 0.0001)
      diveSteps++
    }
    assert(p.y > submergedGround(x, z))
    under++
    const point = returnPoint(p)
    assert(!overhead(point.x, point.z) && !anchored(point.x, point.z, 0.434))
    assert(!quayWall(point.x, point.z, 0.43))
    recover++
  }

  for (let j = 0; j < 1200; j++) {
    const t = j / 24
    floatOn(o, t, j < 600 ? 0 : 0.861)
    const a = Math.abs(o.roll),
      b = Math.abs(o.pitch)
    assert(a < 0.176 && b < 0.093 && abs(o.y) < 0.286)
    const u = o.m.h * o.sy
    const contact = mooringOffset(o.m) * o.sx - (1.023 * w + u * 1.392 * sin(a))
    gap = min(gap, contact)
    assert(contact > 0.5)
    leeway = max(leeway, hypot(o.pitch, o.roll))
    moored++
  }
  surface++
}
assert(overlap === 0)
assert(under > 180)
for (let group of groups) {
  const f = new Joiner(2)
  dryDock(f, group[0].m)
  // The position weight reaches one on every fixed quay eyelet.
  let end = 0
  for (let k = 3; k < f.c.length; k += 4) {
    const mat = f.c[k]
    if (mat < 52 || mat > 53) continue
    if (mat === 53) end++
  }
  assert(end >= 80)
}
console.log({
  posts: posts.length,
  peak,
  waterline,
  sub,
  under,
  recover,
  diveSteps,
  moored,
  surface,
  hullGap,
  leeway,
  low,
  gap,
})

let probes = 0,
  stops = 0,
  rotated = 0
for (const o of boats) {
  const [nx, nz] = compass[o.face],
    n = mooringOffset(o.m) * o.sx + 3.744
  const p = {
    ...global(o.x - nx * n, o.z - nz * n),
    y: 4.94,
    mode: 'walk',
    yaw: -0.21,
    pitch: 0.086,
    now: 0,
    storm: 0,
  }
  const b = berth(p)
  assert(b)
  launch(p)
  assert(hypot(p.x - b.bay.x, p.z - b.bay.z) < 0.003)
  const h0 = p.heading
  for (let j = 0; j < 680; j++) {
    p.now += 1 / 48
    const v = p.v
    const force = j < 63 ? 0 : j < 264 ? 1 : j < 399 ? -1 : 1
    const side = j < 63 ? (o.code % 2 ? 1 : -1) : j < 191 ? 0 : Math.cos(j * 0.061 + o.code)
    sail(p, 1 / 48, force, side, true, false)
    if (j === 62 && Math.abs(p.heading - h0) > 0.23) rotated++
    if (v > 0 && p.v < 0 && force === 1) stops++
    assert(openWater(p.x, p.z))
    assert(skiffHull(p.x, p.z, p.heading))
    probes++
  }
  const at = moor(p)
  assert(Number.isFinite(at.x) && Number.isFinite(at.z))
}
assert(stops > 0 && rotated > 175)
console.log({ probes, stops, rotated })

// Both terrain shaders are at the 16-texture floor on phones. No hull
// or wall occupies an extra sampler. Verify the packed chamfers do not
// change shape at the transition from one active island to the next.
const U = {}
sheet((name, value) => {
  U[name] = { value }
}, Vector4)
const lines = waterlineChart(U)
let views = 0,
  visible = 0
for (const p of [...islands, ...boats]) {
  const x = p.x + harbour.x,
    z = p.z + harbour.z
  lines({ x, z, y: 1.68 })
  const hulls = U.canalBoxes.value.slice(6, 6 + U.draftCount.value)
  const shores = U.canalBoxes.value.slice(0, U.quayCount.value)
  assert(U.canalBoxes.value.length === 20 && U.draftCount.value <= 14 && U.quayCount.value <= 6)
  if (p.o) assert(hulls.some((q) => q.x === p.x && q.y === p.z))
  const o = p.o || p
  const w = shores.find((u) => u.x === o.x && u.y === o.z)
  assert(w && Math.floor(w.z) === o.w && o.d === w.w)
  assert.equal(32 * (w.z - o.w), o.cut)
  views++
  visible += hulls.length
}
lines({ x: 0, y: 1.61, z: 0 })
assert(!U.quayCount.value && !U.draftCount.value)
console.log({ views, visible })
