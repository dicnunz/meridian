// Inspect the leading and trailing faces in the actual indexed geometry.
// In particular, a correct number plate texture does not imply that its
// carrier has cleared the bumper, or that either side can be read.
import { makeAuto } from '../../src/vehicles.js'
import { halfLength, roofHeight } from '../../src/motors/platform.js'
import assert from 'node:assert/strict'
import { archive } from '../encode.js'
globalThis.headData = archive('heads')
let mistakes = 0,
  checks = 0
function certify(i, level) {
  const { body } = makeAuto(i, level, true)
  const { position: p, tint: k } = body.attributes,
    idx = body.index.array
  let yHi = 0,
    nose = -9,
    aft = 9
  for (let j = 0; j < p.count; j++) {
    nose = Math.max(nose, p.getZ(j))
    aft = Math.min(aft, p.getZ(j))
    yHi = Math.max(yHi, p.getY(j))
  }
  const desc = i + ' ' + level
  if (level === 2 && Math.max(nose, -aft) > halfLength(i) + 0.001) {
    console.log(desc, 'Outside bumper', nose, -aft, halfLength(i))
    mistakes++
  }
  if (level === 2 && Math.abs(yHi - roofHeight(i)) > 0.008) {
    console.log(desc, 'Roofline', yHi, roofHeight(i))
    mistakes++
  }
  for (const sign of [-1, 1]) {
    const plate = []
    for (let j = 0; j < p.count; j++) {
      if (k.getW(j) === 56 && p.getZ(j) * sign > 1.2) plate.push([p.getX(j), p.getY(j), sign * p.getZ(j)])
    }
    assert.equal(plate.length, 4)
    const top = plate[3][1],
      bottom = plate[0][1],
      plane = plate[0][2],
      right = Math.abs(plate[0][0]),
      left = -right
    const candidates = []
    for (let j = 0; j < idx.length; j += 3) {
      const a = idx[j],
        b = idx[j + 1],
        c = idx[j + 2]
      const az = sign * p.getZ(a),
        bz = sign * p.getZ(b),
        cz = sign * p.getZ(c)
      if (Math.max(az, bz, cz) < plane - 0.1 || k.getW(a) === 56) continue
      const ax = p.getX(a),
        bx = p.getX(b),
        cx = p.getX(c)
      if (Math.max(ax, bx, cx) < left || Math.min(ax, bx, cx) > right) continue
      const ay = p.getY(a),
        by = p.getY(b),
        cy = p.getY(c)
      if (Math.max(ay, by, cy) < bottom || Math.min(ay, by, cy) > top) continue
      const det = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax)
      if (Math.abs(det) < 1e-13) continue
      candidates.push([ax, ay, az, bx - ax, by - ay, bz - az, cx - ax, cy - ay, cz - az, 1 / det])
    }
    let count = 0,
      dist = -9
    for (let u = 0; u <= 32; u++)
      for (let v = 0; v <= 10; v++) {
        const x = left + (right - left) * (0.035 + (0.93 * u) / 32),
          y = bottom + (top - bottom) * (0.05 + (0.9 * v) / 10)
        let z = -9
        for (const [ax, ay, az, bx, by, bz, cx, cy, cz, inv] of candidates) {
          const s = ((x - ax) * cy - (y - ay) * cx) * inv
          if (s < 0 || s > 1) continue
          const t = ((y - ay) * bx - (x - ax) * by) * inv
          if (t < 0 || s + t > 1) continue
          z = Math.max(z, az + s * bz + t * cz)
        }
        checks++
        if (z > plane + 0.00002) {
          // Exclude the two real fasteners.
          if (v === 9 && (u === 1 || u === 31)) continue
          count++
          dist = Math.max(dist, z - plane)
        }
      }
    if (count) {
      mistakes++
      console.log(desc, sign, 'plate', count, Math.round(dist * 1000) + 'mm')
    }
  }
}
for (let i = 0; i < 8; i++) for (let j of [0, 1, 2]) certify(i, j)
console.log(checks, 'rays', mistakes, 'failed checks')
if (process.env.STRICT) assert.equal(mistakes, 0)
