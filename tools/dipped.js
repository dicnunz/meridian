import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Vector3, Vector4 } from 'three'
import { setHeightMap, ground, wrap } from '../src/land.js'
import { suburbs } from '../src/counties/form.js'
import { lanes, position, wheelsAt } from '../src/counties/circulation.js'
import { mirrorStreet } from '../src/paving.js'
import { dip } from '../src/dipped.js'
const { abs, hypot, min, max, cos, sin } = Math
setHeightMap(readFileSync(process.argv[2]))
const uniform = (value) => ({ value })
const vectors = (n, size = 4) =>
  uniform(Array.from({ length: n }, () => (size === 3 ? new Vector3() : new Vector4())))
const U = {
  beams: vectors(6),
  beamHeight: vectors(6, 3),
  beamCount: uniform(6),
  beamCut: vectors(6, 3),
  autoPose: vectors(12),
  roadScale: vectors(12),
  autoCount: uniform(12),
}
let steps = 0,
  warm = 0,
  masked = 0,
  light = 0,
  shadow = 1e9,
  bad = 0
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++) {
    const plan = suburbs(i, j)
    if (!plan) continue
    for (let lane of lanes(plan))
      for (let distance = 0; distance < lane.length; distance += 33.17) {
        const A = wheelsAt(position(lane, distance, { speed: 0 }))
        const x = wrap(A.x),
          z = A.z
        if (A.y > 4.2 && A.y < 354) {
          assert(mirrorStreet({ x, y: A.y + 1.72, z }, 0.8) > 0)
          assert.equal(mirrorStreet({ x, y: A.y + 1.72, z }, 0.46), 0)
          assert.equal(mirrorStreet({ x, y: A.y + 13.02, z }, 0.8), 0)
          warm++
        }
        for (let n = 0; n < 12; n++) {
          const p = wheelsAt(position(lane, distance + n * 8.611, { speed: 0 }))
          const pitch = (ground(p.x + p.fx, p.z + p.fz) - ground(p.x - p.fx, p.z - p.fz)) * 0.5
          const d = p.x - A.x,
            h = p.y - A.y,
            v = p.z - A.z
          U.autoPose.value[n].set(d, v, p.fx, p.fz)
          U.roadScale.value[n].set(1, 1, h, pitch)
          if (n < 6) {
            U.beams.value[n].copy(U.autoPose.value[n])
            U.beamHeight.value[n].set(h, pitch, 0)
          }
        }
        dip(U)
        for (let mask of U.beamCut.value) {
          if (mask.x > 12 || mask.x < 5.8) bad++
          assert(Number.isFinite(mask.x + mask.y + mask.z))
          light = max(light, abs(mask.y))
          shadow = min(shadow, mask.z)
          masked++
        }
        steps++
      }
  }
for (let n = 0; n < 300; n++) {
  let angle = n * 0.26147,
    x = sin(angle),
    y = cos(angle)
  U.autoCount.value = 3
  U.beamCount.value = 1
  U.autoPose.value[0].set(0, 0, x, y)
  U.autoPose.value[1].set(8.37 * x, 8.37 * y, x, y)
  U.roadScale.value[1].set(1, 1, 7.96, 0)
  U.autoPose.value[2].set(y * 4.1 + x * 13, -x * 4.1 + y * 13, -x, -y)
  U.roadScale.value[2].set(1, 1, 0.02, 0)
  U.beams.value[0].copy(U.autoPose.value[0])
  U.beamHeight.value[0].set(0.06, 0, 0)
  dip(U)
  assert.equal(U.beamCut.value[0].x, 49)
  U.roadScale.value[1].z = 0.067
  dip(U)
  assert(abs(U.beamCut.value[0].x - 6.182) < 0.0001)
}
console.log({ warm, steps, masked, bad, light, shadow })
assert(steps > 47000 && masked > 280000 && warm > 39000)
assert(bad === 0)
