import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { garment } from '../src/cast.js'
import { Matrix4 } from 'three'
const jointMatrix = () => Array.from({ length: 15 }, () => new Matrix4())
import { stride } from '../src/borough/footways/gait.js'

globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
const { abs, min, max, hypot } = Math
let n = 0,
  raw = 0,
  rim = 0,
  cloth = 0,
  knit = 0,
  straw = 0,
  studs = 0,
  lenses = 0,
  fastest = 0,
  largest = 0
const measurements = new Set()
for (let i = 0; i < 24; i++) {
  let size = []
  for (let tier of [0, 1, 2]) {
    const g = garment(i, tier)
    const { shoulders, neck } = g.userData
    const [y, f, b] = shoulders
    assert(y >= 0.471 && y <= 0.545 && f >= 0.11 && f <= 0.16 && b >= 0.056 && b <= 0.121)
    size.push(shoulders)
    measurements.add(shoulders.map((v) => Math.round(v * 1000)).join('/'))
    const { position: p, normal: norm, tint: t, joint: j } = g.attributes
    let lower = 0,
      frame = 0,
      hat = 0
    for (let k = 0; k < p.count; k++) {
      raw++
      const m = t.getW(k)
      if (k >= neck.vertices) {
        assert.equal(j.getX(k), 2)
        if (m > 5 && m < 5.4) {
          frame++
          rim++
        }
        if (abs(m - 5.22) < 0.001) lenses++
        if (abs(m - 5.36) < 0.001) studs++
        if (m > 4.02 && m < 4.4) hat++
        if (abs(m - 4.274) < 0.001) straw++
        if (abs(m - 4.302) < 0.022) knit++
        if (m > 9.427 && m < 9.5 && p.getY(k) < -0.112) {
          lower++
          const normal = norm.getX(k) * p.getX(k) + norm.getZ(k) * (p.getZ(k) - 0.005)
          assert(normal > 0.006)
        }
        assert(Number.isFinite(p.getX(k) + norm.getY(k) + p.getZ(k) + m))
      }
    }
    if (tier === 2) {
      n += lower
      cloth += hat
      assert.equal(lower, 196)
      if ([0, 4, 5, 10, 11, 18, 20].includes(i)) assert(frame > 600)
      if (i % 5 === 3) assert(hat > 420)
    }
  }
  for (let k = 0; k < 2; k++)
    for (let j = 0; j < 3; j++) largest = max(largest, abs(size[k][j] - size[2][j]))
  const joints = jointMatrix()
  let prev
  for (let j = 0; j < 580; j++) {
    const t = j / 60
    stride(joints, i, t, 1.412)
    let p = [joints[11].elements.slice(12, 15), joints[14].elements.slice(12, 15)]
    for (let k of [0, 1]) {
      if (prev) fastest = max(fastest, 60 * hypot(...p[k].map((x, b) => x - prev[k][b])))
    }
    prev = p
  }
}
console.log({ n, raw, rim, cloth, knit, straw, studs, lenses, fastest, largest })
assert(measurements.size >= 10)
assert.equal(largest, 0)
assert(fastest < 2.477)
assert(knit > 500 && straw > 500 && studs > 300 && lenses > 1500)
