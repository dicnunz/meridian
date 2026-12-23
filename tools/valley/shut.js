import assert from 'node:assert/strict'
import { rawPacket, archive } from '../encode.js'
import { makeAuto } from '../../src/vehicles.js'
import { operate } from '../../src/motors/panel.js'

globalThis.coachLight = rawPacket('coach.bin')
globalThis.headData = archive('heads')
const { abs, hypot, min, max } = Math
const rows = []
for (let i = 0; i < 8; i++)
  for (let atRest of [true, false]) {
    const model = makeAuto(i, 2, atRest, true)
    assert(model.body.userData.measured)
    if (atRest) operate(model, i)
    const { tint: mat, uv, normal } = model.body.attributes
    const { tint: glass, uv: ig } = model.windows.attributes
    let points = 0,
      traces = 0,
      tilt = 0
    for (let k = 0; k < mat.count; k++) {
      if ((mat.getW(k) & 255) !== 123) continue
      const s = uv.getX(k) / 10500,
        w = uv.getY(k) / 10500
      assert(abs(s) <= 1 && w > 0.19 && w < 0.32)
      const x = (mat.getX(k) & 255) / 127.5 - 1
      const y = (mat.getX(k) >> 8) / 127.5 - 1
      const z = (mat.getY(k) & 255) / 127.5 - 1
      const a = normal.getX(k),
        b = normal.getY(k),
        c = normal.getZ(k)
      assert(hypot(x, y, z) > 0.58 && hypot(a, b, c) > 0.58)
      tilt = max(tilt, abs(x * a + y * b + z * c))
      points++
    }
    for (let k = 0; k < glass.count; k++) {
      if ((glass.getW(k) & 255) !== 51 || ig.getX(k) >= 0) continue
      const u = ig.getX(k) / 10500,
        v = ig.getY(k) / 10500
      assert(u >= -2 && u <= -1)
      assert((v >= 0 && v <= 1) || (v >= 2 && v <= 3))
      traces++
    }
    assert(points >= 600 && tilt < 0.11)
    rows.push([i, atRest, points, traces, Number(tilt.toFixed(4))])
  }
assert.equal(rows.filter((r) => r[3] === 0).length, 2)
console.table(rows)
// Box-integrated coverage of a 5 mm gap under motion. For every
// phase of a 1-pixel camera shift, support must conserve the width.
let phases = 0
for (const w of [0.08, 0.128, 0.397, 0.721, 1.4, 1.9, 2.1, 3.41, 8.2]) {
  for (let k = 0; k <= 256; k++) {
    let sum = 0
    for (let i = -12; i < 12; i++) {
      const x = abs(i + k / 256)
      sum += max(0, min(x + 0.5, w * 0.5) - max(x - 0.5, -0.5 * w))
    }
    assert(abs(sum - w) < 1e-6)
    phases++
  }
}
console.log({ phases })
