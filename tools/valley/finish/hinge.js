import assert from 'node:assert/strict'
import { rawPacket, archive } from '../../encode.js'
import { makeAuto } from '../../../src/vehicles.js'
import { operate, fittings } from '../../../src/motors/panel.js'
import { doors } from '../../../src/motors/openings.js'
globalThis.coachLight = rawPacket('coach.bin')
globalThis.headData = archive('heads')
const { abs, sqrt, max, min } = Math
const shapeBytes = (g) =>
  Object.values(g.attributes).reduce((n, a) => n + a.array.byteLength, g.index.array.byteLength)
function area(g) {
  const ix = g.index.array,
    p = g.attributes.position.array,
    t = g.attributes.tint.array
  let a = 0,
    b = 0,
    w = 0,
    glass = 0,
    lo = 0,
    hi = 0,
    small = 0
  for (let j = 0; j < ix.length; j += 3) {
    const m = ix[j],
      n = ix[j + 1],
      r = ix[j + 2]
    const u = m * 3,
      v = n * 3,
      l = r * 3
    const dx = (p[v] - p[u]) / 24800,
      dy = (p[v + 1] - p[u + 1]) / 31200,
      dz = (p[v + 2] - p[u + 2]) / 12000
    const ex = (p[l] - p[u]) / 24800,
      ey = (p[l + 1] - p[u + 1]) / 31200,
      ez = (p[l + 2] - p[u + 2]) / 12000
    const d = 0.5 * sqrt((dy * ez - dz * ey) ** 2 + (dz * ex - dx * ez) ** 2 + (dx * ey - dy * ex) ** 2)
    if (d < 1e-11) small++
    a += d
    const mark = (i) => (t[i * 4 + 3] >> 15 ? Math.sign(p[3 * i]) : 0)
    assert.equal(mark(m), mark(n))
    assert.equal(mark(m), mark(r))
    if (!mark(m)) continue
    const k = t[m * 4 + 3] & 255
    assert(k !== 55 && !(k >= 110 && k < 120) && k !== 146 && k !== 160)
    if (k === 51) glass += d
    if (mark(m) > 0) hi += d
    else lo += d
    if (d > 0) w++
    b += d
  }
  return { area: a, open: b, w, glass, lo, hi, small }
}
let samples = 0,
  bytes = 0,
  hot = 0,
  fragments = 0,
  n = 0,
  tests = 0
for (let i = 0; i < 8; i++) {
  const shape = makeAuto(i, 2, true, true)
  const before = shapeBytes(shape.body) + shapeBytes(shape.windows)
  const glass = area(shape.windows).area
  const measured = shape.body.userData.measured
  const start = performance.now()
  const { body, windows } = operate(shape, i)
  const count = shapeBytes(body) + shapeBytes(windows)
  const delay = performance.now() - start
  const metal = area(body),
    after = area(windows)
  assert(measured)
  const pieces = fittings(i)
  assert(pieces.every((o) => o.mesh.userData.measured))
  for (const piece of pieces) samples += piece.mesh.attributes.position.count
  assert(abs(after.area - glass) < 0.0006)
  assert(metal.lo > 1.2 && metal.hi > 1.2 && abs(metal.lo - metal.hi) < 0.12)
  assert(after.lo > 0.095 && after.hi > 0.095 && abs(after.lo - after.hi) < 0.01)
  const hub = doors[i]
  const form = body.attributes
  let deviation = 0
  for (const set of [form, windows.attributes]) {
    for (let j = 0; j < set.position.count; j++) {
      const k = set.tint.getW(j)
      if (k < 32768) continue
      const x = abs(set.position.getX(j)) / 24800 - hub.side,
        z = set.position.getZ(j) / 12000 - hub.hinge
      const angle = 1.106,
        c = Math.cos(angle),
        s = Math.sin(angle)
      const u = x * c - z * s,
        v = x * s + z * c
      deviation = max(deviation, abs(x * x + z * z - u * u - v * v))
      tests++
    }
  }
  assert(deviation < 1e-12)
  bytes += count - before
  hot += delay
  fragments += metal.w + after.w
  n += metal.small + after.small
  console.log(
    i,
    [metal.lo, metal.hi, after.lo, after.hi, metal.small, after.small, delay, count - before]
      .map((x) => +x.toFixed(4))
      .join(' '),
  )
}
assert.equal(n, 0)
assert(tests > 120000 && fragments > 170000)
assert(samples > 133000)
console.log({ samples, bytes, hot, fragments, degenerate: n, vertices: tests })
