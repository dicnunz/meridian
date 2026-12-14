import { Batch } from '../src/batch.js'
import { forView } from '../src/cluster.js'
import { C, R, rng } from '../src/land.js'
import { south } from '../src/south.js'
import { Matrix4, Frustum, PerspectiveCamera, Vector3 } from 'three'
import assert from 'node:assert/strict'

// Every triangle rejected by a batch must lie entirely beyond one plane.
// Compute per-vertex positions independently, including the local
// coordinates used by the elevated hall and the reversed train.
const random = rng(1733149)
const frustum = new Frustum(),
  cam = new PerspectiveCamera(),
  vp = new Matrix4(),
  matrix = new Matrix4()
let checks = 0,
  rejected = 0,
  views = 0,
  retained = 0,
  restored = 0
const eye = new Vector3(),
  position = new Vector3(),
  vertex = new Vector3()
for (let series = 0; series < 5; series++) {
  const deck = series === 3 ? south : null
  const mesh = new Batch()
  for (let i = 0; i < 396; i++) {
    const size = series === 0 ? 345 : series === 1 ? 76 : series === 2 ? 640 : 48
    const height = series === 0 ? 280 : series === 1 ? 6 : series === 2 ? 52 : 14
    const x = (random() - 0.5) * size,
      z = (random() - 0.5) * size,
      y = random() * height
    mesh.origin(x, y, z, random() * 6.28)
    const f = series === 0 ? 0.08 + random() * 1.82 : 0.043 + 0.53 * random()
    for (let j = 0; j < 3; j++)
      mesh.box(f * random(), f * random(), f * random(), f * 9.66, f * 8.29, f * 10.96, 0xd3d0be)
  }
  const g = mesh.build()
  const source = g.index.array.slice()
  const cull = forView(g, series === 0 ? 12 : 4, 0.088, series === 4 ? 'axis' : deck)
  for (let t = 0; t < 66; t++) {
    const x = series === 2 ? C * 0.49979 : (deck?.x ?? 5519)
    const z = deck?.z ?? 17348,
      h = deck?.top ?? (series === 1 ? 1052 : 39)
    eye.set(x + (random() - 0.5) * 89, h + random() * 12, z + (random() - 0.5) * 77)
    if (eye.x > C * 0.5) eye.x -= C
    matrix.makeRotationY(series === 1 && t % 2 === 0 ? Math.PI : 0)
    if (!deck) matrix.setPosition(x, h, z)
    if (series === 4) {
      eye.y = R + 77 * (random() - 0.5)
      matrix.makeRotationZ(0.57)
      matrix.setPosition(1.1, 3, 17348)
    }
    cam.fov = 36 + 63 * random()
    cam.aspect = 0.47 + random() * 2
    cam.near = 0.03
    cam.far = 150000
    cam.rotation.set(-0.91 + random() * 1.82, 6.28 * random(), 0.14 * (random() - 0.5), 'YXZ')
    cam.updateMatrixWorld()
    cam.updateProjectionMatrix()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse))
    cull.select(eye, frustum, matrix)
    views++
    let index = 0
    for (let group of cull.list) {
      if (group.on) {
        retained += (group.end - group.start) / 3
        for (let j = group.start; j < group.end; j++) assert.equal(g.index.array[index++], source[j])
        continue
      }
      for (let j = group.start; j < group.end; j += 3) {
        let mask = 63
        for (let k = j; k < j + 3; k++) {
          const local = position.fromBufferAttribute(g.attributes.position, source[k]).applyMatrix4(matrix)
          const h = deck ? local.y + deck.top : local.y
          const a = deck ? (deck.x - eye.x) / R + local.x / (R - h) : (local.x - eye.x) / R
          const z = deck ? deck.z + local.z : local.z
          vertex.set((R - h) * Math.sin(a), R - eye.y - (R - h) * Math.cos(a), z - eye.z)
          if (series === 4) {
            const phi = eye.x / R,
              cs = Math.cos(phi),
              sn = Math.sin(phi)
            vertex.set(
              cs * local.x + sn * local.y,
              cs * local.y - sn * local.x + R - eye.y,
              local.z - eye.z,
            )
          }
          for (let section = 0; section < 6; section++)
            if (frustum.planes[section].distanceToPoint(vertex) >= 0) mask &= ~(1 << section)
          checks++
        }
        rejected++
        assert(mask !== 0, 'Visible triangle omitted')
      }
    }
    assert.equal(index, g.drawRange.count)
    if (t % 7 === 2) {
      cull.restore()
      assert.deepEqual(g.index.array, source)
      assert.equal(g.drawRange.count, source.length)
      restored++
    }
  }
}
console.log({ views, rejected, retained, checks, restored })
assert(rejected > 1100000 && retained > 125478)
