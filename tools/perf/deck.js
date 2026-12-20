import { Frustum, Matrix4, PerspectiveCamera, Vector3 } from 'three'
import { strict as assert } from 'node:assert'
import { deckBottom, trimMirror } from '../../src/mirrorGate.js'
import { reflectScene, restoreScene } from '../../src/paving.js'

const camera = new PerspectiveCamera(),
  eye = new Vector3(8, 4.1, 24)
const point = new Vector3(),
  world = new Vector3(),
  mult = new Matrix4(),
  frustum = new Frustum()
let seed = 74938,
  covered = 0,
  skipped = 0,
  lost = 0,
  area = 0,
  sampled = 0,
  tested = 0
const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
for (let i = 0; i < 1200; i++) {
  const pitch = r() * 2.85 - 1.425
  const roll = i % 9 === 0 ? 3.14 * (2 * r() - 1) : 0.36 * (2 * r() - 1)
  camera.rotation.set(pitch, 6.28 * r(), roll, 'YXZ')
  camera.fov = 21 + r() * 80
  camera.clearViewOffset()
  camera.aspect = 0.42 + r() * 2.19
  const height = 28 + Math.floor(r() * 1470)
  if (i % 4 === 0)
    camera.setViewOffset(3200, 1800, Math.floor(1350 * r()), Math.floor(810 * r()), 1600, 900)
  camera.updateProjectionMatrix()
  const original = camera.quaternion.clone()
  const position = eye.clone()
  const inverse = camera.projectionMatrixInverse
  reflectScene(eye, camera, 1, true)
  camera.updateMatrixWorld()
  mult.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const y = deckBottom(camera, height)
  assert(y >= 0 && y <= height)
  if (y === height) skipped++
  area += y / height
  frustum.setFromProjectionMatrix(mult)
  trimMirror(frustum, mult, y / height)
  for (let j = 0; j < 320; j++) {
    const u = r(),
      v = r()
    // A primary pixel that sees the lower deck may offset its reflected
    // coordinate by any of the shader taps. Keep the bilinear margin.
    point
      .set(u * 2 - 1, v * 2 - 1, 0.1)
      .applyMatrix4(inverse)
      .applyQuaternion(original)
    if (point.y < 0) {
      const first = Math.max(0, Math.floor((1 - v - 0.144) * height - 0.5))
      assert(first >= y, [i, u, v, y, first, height, pitch, roll])
      covered++
    }
    if (v * height > y + 1e-6) {
      world.set(u * 2 - 1, v * 2 - 1, 0.03).unproject(camera)
      if (!frustum.containsPoint(world)) lost++
      tested++
    } else if (v * height < y - 1) {
      world.set(u * 2 - 1, v * 2 - 1, 0.03).unproject(camera)
      assert(!frustum.containsPoint(world))
    }
    sampled++
  }
  restoreScene(eye, camera)
  assert(camera.quaternion.equals(original))
  assert(eye.equals(position))
}
assert.equal(lost, 0)
assert(area > 300 && skipped > 120)
console.log({ tested, lost, skipped, covered, area: area / 1200, sampled })
