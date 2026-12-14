import assert from 'node:assert/strict'
import { Box3, Matrix4, Frustum, PerspectiveCamera, Vector3, InstancedBufferAttribute } from 'three'
import { Batch } from '../src/batch.js'
import { R, rng } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { pattern, visibleRepeat } from '../src/repetition.js'
const r = rng(3441)
const cam = new PerspectiveCamera(69, 1.571, 0.061, 4000),
  vp = new Matrix4()
const frustum = new Frustum(),
  eye = new Vector3()
const vertex = new Vector3()
let possible = 0,
  rejected = 0,
  visible = 0,
  tests = 0
for (let series = 0; series < 8; series++) {
  const a = new Batch()
  for (let i = 0; i < 6; i++)
    a.box(
      10 * r() * series * 0.521,
      15 * r(),
      4 * r(),
      0.5 + 18 * r(),
      0.3 + 14 * r(),
      1 + 7 * r(),
      0x3e4438,
    )
  const g = a.build(),
    count = 93
  const offsets = new Float32Array(count * 4)
  const anchor = new Vector3(bell.x, bell.top, bell.z)
  const world = []
  for (let i = 0; i < count; i++) {
    offsets.set([(r() - 0.5) * 208, 81 * r() - 30, (r() - 0.5) * 260, r() * 6.281], 4 * i)
    const t = offsets[4 * i + 3],
      ca = Math.cos(t),
      sa = Math.sin(t)
    const points = []
    for (let k = 0; k < a.p.length; k += 3) {
      const x = a.p[k],
        z = a.p[k + 2]
      points.push([
        anchor.x + offsets[i * 4] + x * ca + z * sa,
        anchor.y + offsets[i * 4 + 1] + a.p[k + 1],
        anchor.z + offsets[i * 4 + 2] + z * ca - x * sa,
      ])
    }
    world.push(points)
  }
  g.setAttribute('fit', new InstancedBufferAttribute(offsets, 4))
  const boxes = pattern(g, anchor)
  for (let j = 0; j < 60; j++) {
    cam.rotation.set(2 * (r() - 0.5), r() * 6.28, (r() - 0.5) * 1.2, 'YXZ')
    cam.updateMatrixWorld()
    eye.set(anchor.x + 257 * (r() - 0.5), anchor.y + 80 * r(), anchor.z + 269 * (r() - 0.5))
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    for (let i = 0; i < count; i++) {
      const show = visibleRepeat(frustum, eye, boxes, i)
      possible++
      if (show) continue
      rejected++
      let outside = 63
      for (const [x, y, z] of world[i]) {
        const rad = R - y,
          t = (x - eye.x) / R
        vertex.set(rad * Math.sin(t), R - eye.y - rad * Math.cos(t), z - eye.z)
        for (let k = 0; k < 6; k++) if (frustum.planes[k].distanceToPoint(vertex) >= 0) outside &= ~(1 << k)
        tests++
      }
      assert(outside, 'A visible item was rejected')
    }
  }
}
assert(rejected > possible * 0.2)
console.log({ possible, rejected, tests })
