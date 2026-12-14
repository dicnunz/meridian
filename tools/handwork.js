import assert from 'node:assert/strict'
import { Matrix4, Vector3, Quaternion, Euler } from 'three'
import { models } from '../src/bell/market/luggage.js'
import { handwork } from '../src/bell/handwork.js'
import { poseJoint } from '../src/hiking.js'
import { Batch } from '../src/batch.js'
const j = Array.from({ length: 15 }, () => new Matrix4())
const a = new Vector3(),
  b = new Vector3()
const output = {}
let error = 0,
  steps = 0
const c = new Vector3(),
  q = new Quaternion(),
  angle = new Euler()
let totals = {}
let sources = {}
for (let [key, make] of Object.entries(models)) {
  let B = new Batch(true)
  make(B)
  assert(B.p.length > 12)
  assert(B.p.every(Number.isFinite) && B.c.every(Number.isFinite))
  const min = [100, 100, 100],
    max = [-100, -100, -100]
  for (let i = 0; i < B.p.length; i++) {
    min[i % 3] = Math.min(min[i % 3], B.p[i])
    max[i % 3] = Math.max(max[i % 3], B.p[i])
  }
  let bounds = []
  for (let k = 0; k < 8; k++) bounds.push(new Vector3(...min.map((v, i) => (k & (1 << i) ? max[i] : v))))
  sources[key] = B.i.length / 3
  let lowStand = 1e6,
    lowSit = 1e6,
    high = 0,
    maximum = 0
  const casual = ['satchel', 'provisions', 'luggage'].includes(key)
  for (let seat of casual ? [false] : [false, true])
    for (let build of [0.924, 0.989, 1.067]) {
      let last
      for (let n = 0; n < 420; n++) {
        const t = n / 30
        const speed = seat ? 0 : Math.max(0, Math.sin(t * 0.61)) * 1.6
        const hip = seat ? 0.464 / build + 0.087 : 0.902 - (0.026 * Math.cos(11.673 * t) * speed) / 1.6
        poseJoint(
          j,
          0,
          0.016 * Math.sin(t * 5.174),
          hip,
          0.009,
          seat ? 0.156 : 0.081,
          0.109 * Math.sin(t * 5.174),
          0.031 * Math.cos(t * 5.174),
        )
        poseJoint(j, 2, 0.0, hip + 0.56, 0.071, 0.136, 0.054, 0)
        for (let side of [-1, 1]) {
          let r = side < 0 ? 9 : 12
          for (let k = 0; k < 3; k++)
            poseJoint(j, r + k, side * 0.219, hip + 0.438 - 0.266 * k, 0.042 + 0.062 * k, -0.782)
        }
        handwork(output, key, j, build * 0.958, build, t, speed, 0, seat)
        assert(Object.values(output).every(Number.isFinite))
        for (let r of [9, 12]) {
          if (
            key === 'satchel' ||
            (key === 'provisions' && r === 9) ||
            (['luggage', 'drink', 'device'].includes(key) && r === 12)
          )
            continue
          for (let i = 0; i < 2; i++) {
            a.setFromMatrixPosition(j[r + i])
            b.setFromMatrixPosition(j[r + i + 1])
            error = Math.max(error, Math.abs(a.distanceTo(b) - (i ? 0.259 : 0.303)))
          }
        }
        q.setFromEuler(angle.set(output.pitch, output.yaw, output.roll, 'YXZ'))
        c.set(output.x, output.y, output.z)
        if (last) maximum = Math.max(maximum, c.distanceTo(last))
        last = c.clone()
        for (let pt of bounds) {
          const y = a.copy(pt).applyQuaternion(q).add(c).y
          if (seat) lowSit = Math.min(lowSit, y)
          else lowStand = Math.min(lowStand, y)
          high = Math.max(high, y)
        }
        steps++
      }
    }
  assert(lowStand > 0.073 && high < 2 && maximum < 0.049, 'standing and motion envelope for ' + key)
  if (!casual) assert(lowSit > 0.791, 'seat surface clearance for ' + key)
  totals[key] = [lowStand, lowSit, high, maximum].map((v) => (v > 1e4 ? '-' : +v.toFixed(4)))
}
console.log({ steps, error, totals, sources })
assert(error < 1e-6)
