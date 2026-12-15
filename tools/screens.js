import * as T from 'three'
import assert from 'node:assert/strict'
import { viewInstances } from '../src/viewInstances.js'
import { rng, R, C, L, wrap } from '../src/land.js'
const rand = rng(178)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(65, 1.5, 0.02, 180000),
  frustum = new T.Frustum(),
  vp = new T.Matrix4(),
  eye = new T.Vector3(),
  test = new T.Vector3()
const compact = viewInstances(scene)
const count = 320
let seen = 0,
  rejected = 0,
  total = 0
for (const [kind, key, axis] of [
  ['bird', 'anchor'],
  ['distant-fleet', 'carPosition'],
  ['distant-lamps', 'carPosition'],
  ['objects', 'place'],
  ['sapling', 'plant'],
  ['floor-close', 'rooted', 'form'],
  ['floor-far', 'rooted', 'form'],
]) {
  const city = key === 'carPosition'
  const source = new T.InstancedBufferGeometry()
  const shape = new T.BoxGeometry(0.674, 1.81, 0.746).translate(0, 0.927, 0)
  const pos = shape.attributes.position
  source.setAttribute('position', pos)
  source.setIndex(shape.index)
  const root = new T.InstancedBufferAttribute(new Float32Array(count * (axis ? 3 : 4)), axis ? 3 : 4)
  source.setAttribute(key, root)
  const serial = new T.InstancedBufferAttribute(new Float32Array(count * 2), 2)
  source.setAttribute('serial', serial)
  const sizes = new T.InstancedBufferAttribute(new Float32Array(count * 4), 4)
  if (axis) source.setAttribute(axis, sizes)
  source.instanceCount = count
  const ob = new T.Mesh(source)
  ob.userData.kind = kind
  ob.layers.enable(2)
  scene.add(ob)
  const scale = []
  for (let t = 0; t < 78; t++) {
    const x = t % 3 === 0 ? C * 0.5 - 0.05 : (rand() - 0.5) * C,
      z = (rand() - 0.5) * L,
      y = rand() * 150
    eye.set(x, y, z)
    if (city) ob.position.set(x - 456.22, 0, z + 340.14)
    camera.fov = 21 + rand() * 72
    camera.aspect = 0.52 + 2 * rand()
    camera.rotation.set((rand() - 0.5) * 2.04, rand() * 2 * Math.PI, rand() * 0.99, 'YXZ')
    camera.updateMatrixWorld()
    camera.updateProjectionMatrix()
    frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    for (let i = 0; i < count; i++) {
      const u = wrap(x + (rand() - 0.5) * 140),
        v = y + (rand() - 0.5) * 13,
        w = z + (rand() - 0.5) * 140
      const f = 0.05 + rand() * 7
      scale[i] = city ? 1 : f
      serial.setXY(i, i, t)
      if (axis) {
        root.setXYZ(i, u, v, w)
        sizes.setXYZW(i, 0, 0, f, 1)
      } else if (city) root.setXYZW(i, u - ob.position.x, v, w - ob.position.z, Math.sin(f))
      else root.setXYZW(i, u, v, w, f)
    }
    root.needsUpdate = true
    compact.select(frustum, eye, t % 2 ? 2 : 0)
    const kept = new Set()
    if (ob.visible)
      for (let i = 0; i < ob.geometry.instanceCount; i++) {
        const attr = ob.geometry.attributes.serial
        const id = attr.getX(i)
        assert(!kept.has(id))
        kept.add(id)
        assert.equal(attr.getY(i), t)
        assert.equal(ob.geometry.attributes[key].getX(i), root.getX(id))
      }
    seen += kept.size
    total += count
    for (let i = 0; i < count; i++) {
      if (kept.has(i)) continue
      rejected++
      let mask = 63
      for (let j = 0; j < pos.count; j++) {
        const a = (root.getX(i) + pos.getX(j) * scale[i] + ob.position.x - eye.x) / R
        const h = root.getY(i) + pos.getY(j) * scale[i]
        test.set(
          (R - h) * Math.sin(a),
          R - eye.y - (R - h) * Math.cos(a),
          root.getZ(i) + pos.getZ(j) * scale[i] + ob.position.z - eye.z,
        )
        for (let k = 0; k < 6; k++) if (frustum.planes[k].distanceToPoint(test) >= 0) mask &= ~(1 << k)
      }
      if (!mask) assert.fail('Discarded visible ' + kind + ' ' + i)
    }
    compact.restore()
    assert.equal(ob.geometry, source)
    assert(ob.visible)
  }
  scene.remove(ob)
  source.dispose()
}
assert(seen + rejected === total && seen > 2000 && rejected > 10000)
console.log({ seen, rejected, total })
