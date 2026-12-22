import { Vector3, Matrix4 } from 'three'
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { setHeightMap, ground, homeZ, mod } from '../../../src/land.js'
import { limbs, sampleGrazer, range, grazers } from '../../../src/range.js'
import { poseBovine } from '../../../src/gait.js'
setHeightMap(surveyImage().rgba)
const joints = Array.from({ length: 19 }, () => new Matrix4())
const sole = new Vector3(),
  gap = new Vector3()
let mismatch = 0,
  min = 1,
  max = -1,
  contacts = 0,
  squares = 0
const p = { x: 2.13, z: homeZ - 1, y: ground(2.13, homeZ - 1) + 1.72 }
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 32; j++) {
    if (!range(i, j)) continue
    for (let k = 0; k < grazers.length; k++)
      for (let t = 0; t < 76; t += 6.791) {
        const a = sampleGrazer(i, j, k, t)
        a.y = ground(a.x, a.z)
        const s = Math.sin(a.yaw),
          c = Math.cos(a.yaw)
        poseBovine(joints, p, a, t)
        for (let leg = 0; leg < 4; leg++) {
          const heel = limbs(leg)[2]
          const pad = joints[15 + leg]
          mismatch = Math.max(
            mismatch,
            sole
              .fromArray(heel)
              .applyMatrix4(pad)
              .distanceTo(gap.fromArray(heel).applyMatrix4(joints[8 + leg * 2])),
          )
          const u = mod(a.phase / 1.27 + [0.23, 0.73, 0, 0.5][leg], 1)
          if (u > 0.651 && a.speed > 0.024) continue
          for (let side of [-0.044, 0.044])
            for (let move of [-0.044, 0.101]) {
              const { x, y, z } = sole.set(heel[0] + side, 0, heel[2] + move).applyMatrix4(pad)
              const floor = ground(a.x + a.size * (c * x + s * z), a.z + a.size * (c * z - s * x))
              const h = a.y + y * a.size - floor
              min = Math.min(h, min)
              max = Math.max(h, max)
              squares += h * h
              contacts++
            }
        }
      }
  }
const rms = Math.sqrt(squares / contacts)
console.log({ contacts, mismatch, min, max, rms })
assert(contacts > 100000 && mismatch < 1e-6 && rms < 0.001 && min > -0.016 && max < 0.016)
