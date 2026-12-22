import assert from 'node:assert/strict'
import * as T from 'three'
import { reflectionTarget } from '../../src/reflection.js'
import { R } from '../../src/land.js'
const pick = reflectionTarget()
const camera = new T.PerspectiveCamera(63, 16 / 9, 0.08, 168000)
const point = new T.Vector3()
const eye = new T.Vector3(43.53, 4.68, -25811.58)
const target = (x, y, z, r = 3.3) => ({
  position: new T.Vector3(x, y, z),
  visible: true,
  userData: { kind: 'motor', wheels: true, rigidRadius: r },
})
const coupe = target(35.141, 2.96, -25800.86)
const pickUp = target(29.189, 2.96, -25801.126)
camera.rotation.set(0.054, 0.1184, 0, 'YXZ')
assert.equal(pick(eye, camera, [coupe, pickUp]), null)
camera.rotation.set(-0.113, 2.641, 0, 'YXZ')
assert.equal(pick(eye, camera, [coupe, pickUp]), coupe)
let seed = 902
const rng = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
let visible = 0,
  tested = 0,
  skip = 0,
  total = 0,
  miss = 0
for (let i = 0; i < 78000; i++) {
  eye.set((rng() - 0.5) * 94000, rng() * 1430, (rng() - 0.5) * 98000)
  const yaw = (rng() - 0.5) * Math.PI * 2
  camera.rotation.set((rng() - 0.5) * Math.PI, -yaw, (rng() - 0.5) * 0.47, 'YXZ')
  camera.aspect = 0.434 + 2.267 * rng()
  camera.fov = 28 + rng() * 65
  camera.updateProjectionMatrix()
  const heading = rng() * Math.PI * 2,
    dist = rng() * 17.83
  const body = target(
    eye.x + dist * Math.sin(heading),
    eye.y - 1.35,
    eye.z - dist * Math.cos(heading),
    rng() > 0.7 ? 7.7 : 3.3,
  )
  const t = pick(eye, camera, [body])
  if (!t) skip++
  total++
  for (let j = 0; j < 24; j++) {
    const len = body.userData.rigidRadius,
      pos = body.position
    const a = rng() * 6.2831853,
      v = 2 * rng() - 1,
      r = Math.sqrt(1 - v * v) * len
    const h = pos.y + v * len
    const f = (pos.x + r * Math.sin(a) - eye.x) / R
    point.set(
      (R - h) * Math.sin(f),
      h - eye.y + (R - h) * (1 - Math.cos(f)),
      pos.z + r * Math.cos(a) - eye.z,
    )
    point.project(camera)
    tested++
    if (Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) < 1) {
      visible++
      if (!t) miss++
    }
  }
}
console.log({ visible, tested, skip, total, miss })
assert(visible > 120000 && miss === 0 && skip > 18000)
