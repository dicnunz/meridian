import assert from 'node:assert/strict'
import { vehicle, overlap, resolve, separate } from '../../src/motors/impacts.js'
const { sin, cos, abs, max, min, PI, hypot } = Math
let seed = 784193
const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
const around = (r) => r * (2 * random() - 1)
function corners(a) {
  const x = a.width - a.bumper,
    z = a.half - a.bumper
  return [
    [-x, z],
    [x, z],
    [x, -z],
    [-x, -z],
  ].map(([u, v]) => [a.x + a.c * u + a.s * v, a.z + a.s * u - a.c * v])
}
function closest(a, b) {
  let best = Infinity
  const list = corners(a)
  const other = corners(b)
  for (let [x, y] of list) {
    for (let i = 0; i < 4; i++) {
      const p = other[i],
        q = other[(i + 1) % 4]
      const u = x - p[0],
        v = y - p[1],
        dx = q[0] - p[0],
        dy = q[1] - p[1]
      const t = min(1, max(0, (u * dx + v * dy) / (dx * dx + dy * dy)))
      const d = hypot(u - dx * t, v - dy * t)
      best = min(d, best)
    }
  }
  return best
}
// An independent test of the convex core and four arcs. Compare to the
// nearest distance over every edge of both cores with a strict tolerance.
function intersect(a, b) {
  const points = corners(a),
    others = corners(b)
  for (const k of [a, b])
    for (const [u, v] of [
      [k.c, k.s],
      [k.s, -k.c],
    ]) {
      const A = points.map(([x, z]) => u * x + v * z),
        B = others.map(([x, z]) => u * x + v * z)
      if (max(...A) < min(...B) || max(...B) < min(...A)) {
        return min(closest(a, b), closest(b, a)) < a.bumper + b.bumper
      }
    }
  return true
}
function mv(a) {
  const px = a.vx / a.im,
    pz = a.vz / a.im
  return [
    px,
    pz,
    a.omega / a.ii + a.cx * pz - a.cz * px,
    px * a.vx + pz * a.vz + (a.omega * a.omega) / a.ii,
  ]
}
const system = (a, b) => {
  const x = mv(a),
    y = mv(b)
  return x.map((u, i) => u + y[i])
}
function audit() {
  let contacts = 0,
    crashes = 0,
    wrong = 0,
    mismatch = 0,
    turn = 0,
    maxMove = 0
  let count = 50000,
    examples = []
  const c = {},
    d = {}
  for (let i = 0; i < count; i++) {
    const a = vehicle({}, i % 8, 0, 0, around(PI), around(50), around(1), around(2))
    const b = vehicle({}, (i >> 3) % 8, around(7), around(7), around(PI), around(30), around(1), around(2))
    const hit = overlap(a, b, c)
    if (hit !== intersect(a, b)) {
      if (examples.length < 3) examples.push([i, a.heading, b.heading, b.x, b.z, c.depth])
      wrong++
    }
    if (!hit) continue
    contacts++
    assert(c.depth > 0)
    assert(abs(hypot(c.nx, c.nz) - 1) < 1e-9)
    if (!overlap(b, a, d) || abs(d.depth - c.depth) > 1e-7) mismatch++
    maxMove = max(maxMove, hypot(d.x - c.x, d.z - c.z))
    const before = system(a, b)
    if (resolve(a, b, c) > 0) {
      crashes++
      if (abs(a.omega) > 0.2) turn++
      const after = system(a, b)
      for (let k = 0; k < 3; k++) assert(abs(after[k] - before[k]) < 1e-6)
      assert(after[3] <= before[3] + 1e-6)
    }
    separate(a, b, c)
    assert(!overlap(a, b, d))
  }
  console.log({ count, contacts, crashes, wrong, mismatch, maxMove, turn, examples })
  assert(!wrong && !mismatch && maxMove < 1e-6)
}
for (const h of [-2, -1, -0.7, 0, 0.256, 1, 2.928]) {
  const a = vehicle({}, 3, 0, 0, h, 22)
  const b = vehicle({}, 3, 4.315 * sin(h), -4.315 * cos(h), h, 0)
  const c = {}
  assert(overlap(a, b, c))
  assert(resolve(a, b, c) > 0)
  assert(abs(a.omega) + abs(b.omega) < 1e-8, 'centred hit')
  assert(hypot(a.vx, a.vz) < hypot(b.vx, b.vz))
}
audit()
