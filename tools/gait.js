import { surveyImage } from './encode.js'
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { ground, homeZ, setHeightMap } from '../src/land.js'
import { limbs, range, sampleGrazer, grazers } from '../src/range.js'
import { poseBovine } from '../src/gait.js'
setHeightMap(process.argv[2] ? fs.readFileSync(process.argv[2]) : surveyImage().rgba)
let n = 0,
  min = 5,
  high = -1,
  footMin = 5,
  footMax = -5,
  flex = 0,
  slip = 0,
  delta = 0
const m = Array.from({ length: 19 }, () => new T.Matrix4())
const p = { x: 2.13, z: homeZ - 1, y: ground(2.13, homeZ - 1) + 1.72 }
const v = new T.Vector3()
for (let i = -32; i < 32; i++)
  for (let j = -31; j <= 32; j++) {
    if (!range(i, j)) continue
    const local = !i && j === -16
    for (let k = 0; k < grazers.length; k++) {
      let last
      for (let t = 0; t < 63; t += local ? 0.014 : 4.532) {
        const a = sampleGrazer(i, j, k, t)
        const { x, z, size, yaw } = a
        a.y = ground(a.x, a.z)
        poseBovine(m, p, a, t)
        const h = (l, xyz) => {
          v.fromArray(xyz).applyMatrix4(m[l])
          const height = ground(
            x + size * (v.x * Math.cos(yaw) + v.z * Math.sin(yaw)),
            z + size * (v.z * Math.cos(yaw) - v.x * Math.sin(yaw)),
          )
          return (a.y - height) / size + v.y
        }
        const low = h(2, [0, 1.047, 1.58])
        min = Math.min(low, min)
        high = Math.max(low, high)
        if (local && last !== undefined) delta = Math.max(delta, Math.abs(low - last))
        last = low
        for (let leg = 0; leg < 4; leg++) {
          const [start, knee, heel] = limbs(leg)
          const foot = h(8 + 2 * leg, heel) - heel[1]
          footMin = Math.min(footMin, foot)
          footMax = Math.max(footMax, foot)
          const joint = v.fromArray(knee).applyMatrix4(m[8 + 2 * leg])
          flex = Math.max(flex, Math.abs(1 - m[8 + 2 * leg].determinant()))
          const gap = joint.distanceTo(new T.Vector3(...knee).applyMatrix4(m[7 + 2 * leg]))
          slip = Math.max(slip, gap)
        }
        n++
      }
    }
  }
console.log({ n, min, high, footMin, footMax, flex, slip, delta })
assert(min > 0 && footMin > -0.00001 && footMax < 0.137 && slip < 0.0001 && flex < 0.45 && delta < 0.082)
