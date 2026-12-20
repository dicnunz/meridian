// Check the ray equation used to restore the gloss of wet marble.
// Independent projection with a rolled, off-axis camera, a tangent
// ground normal, close silhouettes and grazing views.
import { strict as assert } from 'node:assert'
import { Vector3, PerspectiveCamera } from 'three'
import { R } from '../../src/land.js'

const cam = new PerspectiveCamera()
let seed = 1827
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const point = new Vector3(),
  ray = new Vector3(),
  tmp = new Vector3(),
  normal = new Vector3(),
  bent = new Vector3()
const r = new Vector3(),
  q = new Vector3()
let checks = 0,
  climbing = 0,
  ending = 0,
  faded = 0,
  high = 0,
  behind = 0,
  peak = 0
function edge(a, b) {
  return Math.abs(b) < 0.0001 ? 1000 : ((b > 0 ? 0.999 : 0.001) - a) / b
}
for (let i = 0; i < 60000; i++) {
  cam.rotation.set(-0.69 + rand() * 0.98, Math.PI * rand() * 2, 0.86 * (rand() - 0.5), 'YXZ')
  cam.aspect = 0.51 + rand() * 2.44
  cam.fov = 16.5 + rand() * 75
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  const mx = cam.projectionMatrix.elements[0],
    my = cam.projectionMatrix.elements[5]
  const u = rand() * 0.98 + 0.01,
    v = rand() * 0.98 + 0.01
  const h = i % 4 === 0 ? 7.43 : 1.7
  ray.set((u * 2 - 1) / mx, (v * 2 - 1) / my, -1)
  bent.copy(ray).applyQuaternion(cam.quaternion)
  if (bent.y >= -0.003) continue
  // Intersect the actual cylinder, not the parabolic shader approximation.
  const a = bent.x * bent.x + bent.y * bent.y,
    b = -(R - h) * bent.y,
    c = -h * (2 * R - h)
  const z = -c / (b + Math.sqrt(b * b - a * c))
  if (z < 0.43 || z > 73) continue
  point.copy(bent).multiplyScalar(z)
  const yError = Math.abs(point.y + h - (point.x * point.x) / (2 * R))
  assert(yError < 0.017)
  normal.set(-point.x / R, 1, 0).normalize()
  r.copy(bent).reflect(normal).transformDirection(cam.matrixWorldInverse)
  const x = 0.5 * (r.x + ray.x * r.z) * mx,
    y = 0.5 * (r.y + ray.y * r.z) * my
  const max = Math.min(edge(u, x), edge(v, y), 96 / Math.max(0.064, z - 96 * r.z))
  if (max < 0.034 || x * x + y * y < 0.00021) {
    faded++
    continue
  }
  const stop = max * 0.988 * rand()
  const t = (z * stop) / (1 + stop * r.z)
  assert(t >= 0 && t <= 96.00001)
  const depth = z / (1 + stop * r.z)
  tmp.copy(r).applyQuaternion(cam.quaternion)
  q.copy(point).addScaledVector(tmp, t).project(cam)
  const dx = Math.abs(0.5 * (q.x + 1) - u - stop * x),
    dy = Math.abs(0.5 * (q.y + 1) - v - stop * y)
  const dz = Math.abs(z - r.z * t - depth)
  const error = Math.max(dx, dy, dz)
  peak = Math.max(peak, error)
  assert(error < 2e-10)
  assert(Math.abs(q.x) <= 1 && Math.abs(q.y) <= 1)
  if (r.z > 0) behind++
  if (r.z < -0.19) {
    const hint = (z / depth - 1) / r.z
    assert(Math.abs(hint - stop) < 1e-9)
    climbing++
  }
  if (t > 26) ending++
  if (h > 4) high++
  checks++
}
assert(checks > 20000 && behind > 10 && high > 5000 && ending > 100 && climbing > 10000)
console.log(JSON.stringify({ checks, behind, ending, climbing, high, faded, peak }))
