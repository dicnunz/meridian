// Independently check the local envelopes against every sew-up and
// the frustum decisions against transformed vertices in the world.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Matrix4, Object3D, Frustum, PerspectiveCamera, Vector3 } from 'three'
import { wardrobeList } from '../../src/cast.js'
import { jointBounds, poseVisible } from '../../src/poseBounds.js'
import { stride } from '../../src/borough/footways/gait.js'
import { R } from '../../src/land.js'
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
const models = wardrobeList()
let checks = 0
function check(j, x, y, z, pad = 0) {
  const q = jointBounds[j]
  if (Math.abs(x) + pad > q[0] || y - pad < q[1] || y + pad > q[2] || z - pad < q[3] || z + pad > q[4])
    throw Error('Bounds at ' + [j, x, y, z, pad])
  checks++
}
for (const [g] of models) {
  const { position: p, joint, tint, alternate: a } = g.attributes
  for (let i = 0; i < p.count; i++) {
    const j = joint.getX(i),
      x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i),
      m = tint.getW(i)
    // Simultaneous extreme expression offsets, and full grip envelopes.
    const pad = j === 2 ? 0.054 : j === 11 || j === 14 ? 0.115 : 0
    check(j, x, y, z, pad)
    if (m >= 15) check(Math.floor(a.getW(i)), a.getX(i), a.getY(i), a.getZ(i))
    if (m > 9 && m < 9.5) check(0, x, y + 0.56, z + 0.022, pad)
    if ((j === 11 || j === 14) && m > 1.25 && m < 1.32 && a?.getW(i) > 0)
      check(j, a.getX(i), a.getY(i), a.getZ(i), 0.016)
  }
}
let seed = 18734
const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const actor = new Object3D(),
  cam = new PerspectiveCamera(),
  planes = new Frustum(),
  vp = new Matrix4()
const joints = (actor.userData.joints = Array.from({ length: 15 }, () => new Matrix4()))
const eye = new Vector3(),
  root = new Vector3(),
  point = new Vector3()
const zAxis = new Vector3(0, 0, 1)
let total = 0,
  culled = 0,
  vertices = 0
const trials = +process.argv[2] || 2880
for (let i = 0; i < trials; i++) {
  const y = rand() * 380
  eye.set((rand() - 0.5) * R * 6, y + rand() * 2, (rand() - 0.5) * 96000)
  const turn = 2 * Math.PI * rand(),
    radius = 0.08 + Math.pow(rand(), 2) * 3.71
  const x = radius * Math.sin(turn),
    z = radius * Math.cos(turn),
    a = x / R
  actor.position.set(eye.x + x, y - 1.09 + rand() * 1.912, eye.z + z)
  actor.rotation.y = (rand() - 0.5) * 6.28
  const width = rand() * 0.311 + 0.83
  actor.scale.set(width, 0.936 + rand() * 0.17, width)
  stride(joints, i % 24, rand() * 80, rand() * 1.77, rand() - 0.5, {
    u: rand() * 0.09 - 0.045,
    v: rand() * 0.131 - 0.066,
  })
  cam.rotation.set((rand() - 0.5) * 1.83, rand() * 6.28, rand() - 0.5, 'YXZ')
  cam.aspect = 0.46 + rand() * 2.13
  cam.fov = 21 + rand() * 68
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  planes.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
  root.set(
    (R - actor.position.y) * Math.sin(a),
    actor.position.y - eye.y + 2 * (R - actor.position.y) * Math.sin(a * 0.5) ** 2,
    z,
  )
  if (!planes.intersectsSphere({ center: root, radius: 2.204 })) continue
  total++
  if (poseVisible(actor, eye, planes)) continue
  culled++
  const { position: p, joint } = models[i % models.length][0].attributes
  let mask = 63
  for (let v = 0; v < p.count; v++) {
    point
      .fromBufferAttribute(p, v)
      .applyMatrix4(joints[joint.getX(v)])
      .multiply(actor.scale)
      .applyQuaternion(actor.quaternion)
      .applyAxisAngle(zAxis, a)
      .add(root)
    for (let k = 0; k < 6; k++)
      if ((mask >> k) & 1 && planes.planes[k].distanceToPoint(point) >= -0.011) mask &= ~(1 << k)
    vertices++
  }
  assert(mask, 'no common plane for ' + i)
}
assert(culled > total * 0.25)
console.log(JSON.stringify({ wardrobe: models.length, checks, trials, total, culled, vertices }))
