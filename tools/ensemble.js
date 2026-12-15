// Cloth, shoes and accessories can vary between residents with similar
// faces. Check the close and distant construction against the same data.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { Mesh, Matrix4, Vector3, Vector4, Frustum, Sphere } from 'three'
import { wardrobeList } from '../src/cast.js'
import { chorus } from '../src/chorus.js'
import { blendSkin, pieces, dressFor } from '../src/borough/footways/wardrobes.js'

globalThis.wardrobeData = fs.readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = fs.readFileSync('assets/heads.dat').toString('base64')
const models = new Map(wardrobeList().map(([g, , id]) => [id, g]))
const scratch = new Vector3()
const c = chorus()
const pairs = new Map()
const eye = new Vector3(0, 1.73, 0)
const sphere = new Sphere(),
  plane = new Frustum()
const size = new Set()
for (let f = 0; f < 24; f++) {
  const bodies = new Set()
  for (let j = 0; j < 512; j++) {
    const id = 1e7 + j * 24 + f
    const costume = dressFor(f, id)
    assert(costume >= 0 && costume < 24)
    assert.equal(dressFor(f, id), costume)
    bodies.add(costume)
  }
  size.add(bodies.size)
  for (const b of bodies) pairs.set(f * 32 + b, [f, b])
}
let indices = 0,
  vertices = 0,
  counts = 0
let maxRatio = 1
for (const g of models.values()) {
  if (!g.userData.neck) continue
  const { vertices: m, indices: n, skin } = g.userData.neck
  const { head, coat } = pieces(g)
  assert.equal(head, pieces(g).head)
  assert.equal(coat, pieces(g).coat)
  assert.equal(coat.getIndex(), head.getIndex())
  assert.equal(head.getIndex(), g.index)
  assert.equal(head.attributes.position, g.attributes.position)
  assert.equal(coat.attributes.position, g.attributes.position)
  assert.deepEqual(coat.drawRange, { start: 0, count: n })
  assert.deepEqual(head.drawRange, { start: n, count: g.index.count - n })
  assert.equal(n % 3, 0)
  assert(m > 0 && g.attributes.position.count > m)
  assert(skin.every((x) => x > 0 && x <= 255))
  for (let k = 0; k < g.index.count; k++) {
    const j = g.index.array[k]
    assert(j >= 0 && j < g.attributes.position.count)
    assert.equal(j < m, k < n)
  }
  counts++
}
assert.equal(counts, 72)
for (let lod = 0; lod < 3; lod++) {
  for (let [pair, [face, body]] of pairs) {
    const top = models.get(lod * 100 + face),
      base = models.get(lod * 100 + body)
    const m = base.userData.neck,
      n = top.userData.neck
    const tone = blendSkin(scratch, top, base)
    maxRatio = Math.max(maxRatio, ...tone.toArray())
    for (let j = 0; j < 3; j++) assert(Math.abs(tone.getComponent(j) * m.skin[j] - n.skin[j]) < 1e-5)
    if (lod === 2) continue
    const actor = new Mesh(base)
    actor.userData.joints = Array.from({ length: 15 }, () => new Matrix4())
    actor.userData.variation = new Vector4()
    actor.userData.skinMix = tone
    const key = pair + 16000
    const expected = m.vertices + top.attributes.position.count - n.vertices
    const count = m.indices + top.index.count - n.indices
    assert(c.assign(key, lod, actor, top))
    assert.equal(c.close(), 1)
    assert.equal(c.screen(eye, false, plane, sphere, true), 7)
    c.select(1)
    const row = c.rows.find((row) => row.subject === actor)
    assert.equal(row.id, key)
    assert.equal(c.g.drawRange.count, count)
    for (let q = 0; q < 3; q++)
      assert(Math.abs(c.palette.image.data[row.slot * 256 + 252 + q] - tone.getComponent(q)) < 2e-6)
    for (let k = 0; k < count; k++) {
      const i =
        k < m.indices
          ? base.index.array[k]
          : top.index.array[k - m.indices + n.indices] + m.vertices - n.vertices
      const j = c.g.index.array[k] - row.start
      assert.equal(i, j)
      assert(j >= 0 && j < expected)
      indices++
    }
    for (const [name, attribute] of Object.entries(c.g.attributes)) {
      const a = base.attributes[name].array,
        b = top.attributes[name].array
      const stride = attribute.itemSize,
        add = name === 'joint' ? row.slot * 16 : 0
      const origin = row.start * stride
      for (let k = 0; k < expected * stride; k++) {
        const value = k < stride * m.vertices ? a[k] : b[k + stride * (n.vertices - m.vertices)]
        assert.equal(attribute.array[origin + k], value + add)
      }
      attribute.clearUpdateRanges()
    }
    vertices += expected
    const copies = c.info.copies
    assert(c.assign(key, lod, actor, top))
    c.close()
    assert.equal(c.info.copies, copies)
  }
}
assert.equal(c.info.rejected, 0)
assert(pairs.size > 275)
console.log({ counts, pairs: pairs.size, size: [...size], maxRatio, indices, vertices, ...c.info })
