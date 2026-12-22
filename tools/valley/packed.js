// Round-trip the exact arrays sent to the workshop and binding stage.
// A change to the stamping dies also invalidates the irradiance tables.
import assert from 'node:assert/strict'
import { makeAuto } from '../../src/vehicles.js'
import { halfTrack } from '../../src/motors/platform.js'
import { loadCargo, unloadCargo } from '../../src/cargo.js'
import { archive, rawPacket } from '../encode.js'
globalThis.headData = archive('heads')
globalThis.coachLight = rawPacket('coach.bin')
let count = 0,
  full = 0,
  lean = 0,
  lost = 0,
  worst = 0
const delta = {}
function compare(name, a, b) {
  delta[name] = Math.max(delta[name] ?? 0, Math.abs(a - b))
}
function check(g, h, id, body) {
  if (!g) return assert(!h)
  const orig = g.attributes,
    read = h.attributes
  assert.equal(read.normal.normalized, true)
  assert.equal(read.position.normalized, false)
  assert.equal(read.tint.normalized, false)
  assert.equal(read.uv.normalized, false)
  assert(h.userData.forged)
  assert(h.boundingSphere.radius < 4 && h.boundingSphere.radius > 0)
  assert(g.index.count >= h.index.count)
  assert.equal(read.position.count, orig.position.count)
  const idx = g.index.array,
    submitted = h.index.array
  let next = 0
  const points = read.position.array
  const t = read.tint.array
  const k = orig.tint.array
  const n = read.position.count
  count += n
  let quanta = 0
  for (let i = 0; i < n; i++) {
    const j = 4 * i
    const vis = t[j + 1] >> 8
    assert(vis <= 63)
    quanta += vis
    assert(t[j + 3] > 255)
    compare('track', halfTrack(id), (768 + (t[j + 3] >> 8)) * 0.001)
    compare('paint', k[j], (t[j] & 255) / 255)
    compare('paint', k[j + 1], (t[j] >> 8) / 255)
    compare('paint', k[j + 2], (t[j + 1] & 255) / 255)
    compare('axle', k[j + 3], (t[j + 3] & 255) + (t[j + 2] - 32768) / 65536)
    for (let j = 3 * i; j < 3 * i + 3; j++) {
      compare(
        'position',
        orig.position.array[j],
        points[j] / [24800, 31200, 12000][j % 3] + (j % 3 === 1 ? 0.985 : 0),
      )
      compare('normal', orig.normal.array[j], read.normal.array[j] / 32767)
    }
    for (let j = 2 * i; j < 2 * i + 2; j++) compare('uv', orig.uv.array[j], read.uv.array[j] / 10500)
  }
  if (body) {
    assert(h.userData.measured, 'Rebake missing irradiance for model ' + id)
    const factor = quanta / (63 * n)
    assert(factor > 0.5 && factor < 0.95, 'Unusual mean visibility of ' + factor)
  } else assert.equal(quanta, n * 63)
  for (let j = 0; j < idx.length; j += 3) {
    const a = idx[j] * 3,
      b = idx[j + 1] * 3,
      c = idx[j + 2] * 3
    function twice(p) {
      const x = p[b] - p[a],
        y = p[b + 1] - p[a + 1],
        z = p[b + 2] - p[a + 2],
        v = p[c] - p[a],
        w = p[c + 1] - p[a + 1],
        t = p[c + 2] - p[a + 2]
      return (y * t - z * w) ** 2 + (z * v - x * t) ** 2 + (x * w - y * v) ** 2
    }
    if (!twice(points)) {
      lost++
      worst = Math.max(worst, 0.5e6 * Math.sqrt(twice(orig.position.array)))
    } else {
      for (let k = 0; k < 3; k++) assert.equal(submitted[next++], idx[j + k])
    }
  }
  assert.equal(next, submitted.length)
}
for (let i = 0; i < 8; i++)
  for (let parked of [true, false]) {
    const m = makeAuto(i, 2, parked)
    const n = makeAuto(i, 2, parked, true)
    const cargo = loadCargo([[n.body, n.windows, { id: i }]])
    const [[body, glass]] = unloadCargo(structuredClone(cargo.shipment, { transfer: cargo.transfer }))
    check(m.body, body, i, true)
    check(m.windows, glass, i, false)
    full += loadCargo([[m.body, m.windows, {}]]).bytes
    lean += cargo.bytes
  }
console.log({ count, delta, lost, maxLostAreaMM2: worst, full, lean, saved: full - lean })
assert(lean < full * 0.62)
assert(delta.track < 1e-12)
assert(delta.paint <= 0.5 / 255 + 1e-7)
assert(delta.axle <= 0.5 / 65536)
assert(delta.position <= 0.5 / 12000 + 1e-10)
assert(delta.normal <= 0.5 / 32767 + 1e-10)
assert(delta.uv <= 0.5 / 10500 + 1e-10)
assert(lost < 1700)
assert(worst < 1)
