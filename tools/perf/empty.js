import { strict as assert } from 'node:assert'
import { Scene, InstancedBufferGeometry, Mesh, Group, PerspectiveCamera, BufferGeometry } from 'three'
import { omitEmpty } from '../../src/emptyBatches.js'
const camera = new PerspectiveCamera()
const scene = new Scene()
const create = (n, bit = 0) => {
  const g = new InstancedBufferGeometry()
  g.instanceCount = n
  const o = new Mesh(g)
  o.layers.set(bit)
  scene.add(o)
  return o
}
const full = create(5)
const hidden = create(0)
const far = create(0, 1)
const empty = create(0)
const next = create(1)
const parent = create(0)
parent.add(new Group())
const ordinary = new Mesh(new BufferGeometry())
scene.add(ordinary)
hidden.visible = false
let begun = 0,
  finished = 0
scene.onBeforeRender = function (renderer, root, cam, target) {
  assert.equal(this, scene)
  assert.equal(root, scene)
  assert.equal(cam, camera)
  assert.equal(target, begun)
  next.geometry.instanceCount = begun & 1
  begun++
}
scene.onAfterRender = function () {
  assert.equal(empty.visible, true)
  assert.equal(next.visible, true)
  finished++
}
const active = { value: true }
omitEmpty(scene, active)
for (let i = 0; i < 512; i++) {
  const bit = (i >> 1) % 2
  active.value = i % 7 !== 6
  camera.layers.set(bit)
  scene.onBeforeRender(null, scene, camera, i)
  assert.equal(full.visible, true)
  assert.equal(hidden.visible, false)
  assert.equal(ordinary.visible, true)
  assert.equal(parent.visible, true)
  assert.equal(far.visible, !active.value || !bit)
  assert.equal(empty.visible, !active.value || !!bit)
  assert.equal(next.visible, !active.value || !!bit || !!(i & 1))
  scene.onAfterRender(null, scene, camera)
  assert.equal(far.visible, true)
  assert.equal(hidden.visible, false)
  assert.equal(begun, i + 1)
  assert.equal(finished, i + 1)
}
console.log({ begun, finished })
