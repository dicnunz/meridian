// A frontage is visible from both copies of the station seam. Confirm
// selection against an independent full ordering, through tile transfers,
// including updates while the driver is passing on the opposite side.
import assert from 'node:assert/strict'
import { Vector4 } from 'three'
import { surveyImage } from '../../encode.js'
import { ground, shift, setHeightMap, X, Z, C, wrap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { dressTile, tileWidth } from '../../../src/counties/dress.js'
import { loadCargo, unloadCargo } from '../../../src/cargo.js'
import { mount, frontages, lineCount } from '../../../src/counties/windowLight.js'

const { abs, min, max, floor, round } = Math
setHeightMap(surveyImage().rgba)
const net = streets()
const U = {
  day: { value: 0 },
  litGlazing: { value: Array.from({ length: lineCount * 2 }, () => new Vector4()) },
}
function distance(p, b) {
  const u = wrap(p.x - b[0]),
    v = p.z - b[2]
  const k = max(-b[3], min(b[3], u * b[5] - v * b[4]))
  const dx = u - b[5] * k,
    dz = v + b[4] * k
  return dx * dx + dz * dz
}
const list = [
  [14, -29, -380, 0],
  [26, -7, 54, 2],
  [27, -7, 0, -72],
]
for (const q of net.nodes)
  if (q && q.flags & 1 && abs(q.i) === 32 && list.length < 8) list.push([q.i, q.j, 0, 56])
let tests = 0,
  lines = 0,
  steps = 0,
  tiles = 0,
  pairs = 0,
  inactive = 0,
  seams = 0,
  error = 0
for (const [i, j, w, t] of list) {
  const z = j * Z + t,
    x = i * X + shift(z) + w,
    a = floor((x - i * X) / tileWidth),
    b = floor(t / tileWidth)
  const plans = []
  for (let h = -1; h <= 1; h++)
    for (let k = -1; k <= 1; k++) {
      const parts = dressTile(i, j, a + h, b + k, 0)
      if (!parts.length) continue
      tiles++
      const original = parts.flatMap((q) => q[0].userData.lawn?.shopfronts || [])
      const packet = loadCargo(parts)
      const result = unloadCargo(structuredClone(packet.shipment, { transfer: packet.transfer }))
      const saved = []
      for (const [g] of result) {
        if (g.userData.lawn) {
          plans.push(g.userData.lawn)
          saved.push(...g.userData.lawn.shopfronts)
        }
        g.dispose()
      }
      assert.deepEqual(saved, original)
    }
  mount(U, plans)
  const units = plans.flatMap((t) => t.shopfronts)
  for (const q of units) {
    assert.equal(q.length, 8)
    assert(q.every(Number.isFinite))
    assert(abs(1 - q[4] ** 2 - q[5] ** 2) < 0.0001)
    assert(q[3] > 0 && q[6] >= 0 && q[6] <= 1)
  }
  lines += units.length
  for (let s = -42; s <= 42; s += 0.5) {
    const p = { x: x + s, y: ground(x + s, z) + 1.742, z }
    const sorted = units
      .filter((q) => abs(q[1] - p.y) <= 26)
      .map((q) => [q, distance(p, q)])
      .filter((r) => r[1] < 43 * 43)
      .sort((a, b) => a[1] - b[1])
    const count = frontages(p, U, C)
    assert.equal(count, min(lineCount, sorted.length))
    const last = sorted[lineCount]?.[1] ?? 43 * 43
    for (let k = 0; k < count; k++) {
      const a = U.litGlazing.value[2 * k],
        b = U.litGlazing.value[2 * k + 1]
      const d = distance(p, [a.x, a.y, a.z, a.w, b.x, b.y])
      error = max(error, abs(d - sorted[k][1]))
      assert(error < 1e-5)
      assert(abs(a.x - p.x) < 65)
      assert(b.w <= 1.2 && b.w >= 0)
      if (k === count - 1 && last - d < 1) assert(b.w < 0.1)
      tests++
    }
    const old = U.litGlazing.value.slice(0, 2 * count).map((v) => v.clone())
    p.x += C
    const other = frontages(p, U, C)
    assert.equal(other, count)
    for (let k = 0; k < count; k++) {
      const a = U.litGlazing.value[2 * k]
      if (abs(a.x - old[2 * k].x - C) < 0.001) seams++
      else {
        const b = U.litGlazing.value[2 * k + 1]
        assert(abs(distance(p, [a.x, a.y, a.z, a.w, b.x, b.y]) - sorted[k][1]) < 1e-4)
        pairs++
      }
    }
    if (!count) inactive++
    U.day.value = 1
    assert.equal(frontages(p, U, C), 0)
    U.day.value = 0.2
    steps++
  }
  mount(U, null)
  assert.equal(frontages({ x, y: 0, z }, U, C), 0)
}
console.log({ steps, lines, tiles, tests, seams, pairs, inactive, error })
assert(tests > 2600 && seams > 0.9 * tests)
