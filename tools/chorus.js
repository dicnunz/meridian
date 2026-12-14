import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Matrix4, Vector3, Vector4, Sphere, Frustum, PerspectiveCamera, Mesh } from 'three'
import { wardrobeList } from '../src/cast.js'
import { chorus } from '../src/chorus.js'

globalThis.wardrobeData = fs.readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = fs.readFileSync('assets/heads.dat').toString('base64')
const models = new Map(wardrobeList().map(([g, , id]) => [id, g]))
const c = chorus()
const keys = Array.from({ length: 24 }, (_, i) => i).flatMap((i) => [i, i + 100])
function stand(i) {
  const actor = new Mesh(models.get(keys[i % 48]))
  actor.userData.joints = Array.from({ length: 15 }, (_, n) =>
    new Matrix4().makeRotationY(n * 0.037 + i * 0.021).setPosition(0.05 * i, 0.042 * n, 0.165),
  )
  actor.userData.variation = new Vector4((i % 8) * 0.031, 0, 0, 0)
  actor.rotation.y = i * 0.564
  actor.scale.set(1 + i * 0.0005, 0.93 + i * 0.001, 1 + i * 0.0005)
  actor.position.set(((i % 8) - 4) * 4, 0, ((i % 14) - 7) * 2.67)
  return actor
}
const actors = keys.map((_, i) => stand(i))
const camera = new PerspectiveCamera(64, 1.77, 0.03, 1e4)
const planes = new Frustum().setFromProjectionMatrix(camera.projectionMatrix)
const sphere = new Sphere()
const eye = new Vector3(0, 1.72, 0)
let copies = 0
for (let j = 0; j < 103; j++) {
  const step = j === 0 ? 1 : 3,
    n = Math.min(96, 48 * step)
  for (let k = 0; k < n; k++) {
    let i = k % 48,
      id = keys[i]
    if (k >= 48) {
      i = (k * 2) % 48
      id = keys[i]
    }
    const a = actors[i]
    a.position.y = (j % 11) * 0.0312
    assert(c.assign(id, Math.floor(id / 100), a), 'model ' + id)
  }
  assert.equal(c.close(), n)
  const mask = c.screen(eye, false, planes, sphere, true)
  assert.equal(mask, 7)
  for (const bit of [1, 2, 4, 1]) {
    c.select(bit)
    let sum = 0
    for (let row of c.rows) {
      if ((row.mask & bit) === 0) continue
      const slot = row.slot,
        k = slot * 256
      const a = row.subject
      const g = a.geometry
      const data = c.palette.image.data
      assert(Math.abs(data[k + 244] - Math.cos(a.rotation.y) * a.scale.x) < 0.000001)
      assert(Math.abs(data[k + 245] - Math.sin(a.rotation.y) * a.scale.x) < 0.000001)
      assert.equal(data[k + 240], a.position.x)
      assert(Math.abs(data[k + 241] - a.position.y) < 1e-6)
      assert(Math.abs(data[k + 248] - a.userData.variation.x) < 1e-6)
      if (j === 1 && bit === 2) {
        for (let [name, b] of Object.entries(g.attributes)) {
          if (!['position', 'normal', 'uv', 'joint', 'alternate', 'tint'].includes(name)) continue
          let m = c.g.attributes[name]
          const moved = m.array.subarray(row.start * m.itemSize, (row.start + b.count) * m.itemSize)
          if (name === 'joint') {
            for (let i = 0; i < b.count; i++) {
              assert.equal(moved[i], slot * 16 + b.array[i])
            }
          } else assert.deepEqual(moved, b.array)
        }
        for (let i = 0; i < g.index.count; i++)
          assert.equal(c.g.index.array[sum + i], row.start + g.index.array[i])
        for (let i = 0; i < 15; i++)
          for (let j = 0; j < 16; j++) {
            assert(Math.abs(a.userData.joints[i].elements[j] - data[k + i * 16 + j]) < 0.000001)
          }
      }
      sum += a.geometry.index.count
    }
    assert.equal(sum, c.g.drawRange.count)
  }
  if (j > 1) assert.equal(c.info.copies, copies)
  copies = c.info.copies
}
assert.equal(c.info.copies, 96)
assert.equal(c.info.rejected, 0)
c.close()
assert.equal(c.screen(eye, false, planes, sphere, true), 0)
const bytes =
  Object.values(c.g.attributes).reduce((n, v) => n + v.array.byteLength, 0) +
  c.g.index.array.byteLength +
  c.palette.image.data.byteLength
console.log({ ...c.info, bytes })
