// Exercise compact contours across bank reuse, a fast/full switch, split
// wardrobes and reordered reflection passes. Check actual arrays, not just
// counts. A wrong address can quietly wear the previous actor's hat.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Matrix4, Sphere, Frustum, Vector3, Vector4, Mesh, PerspectiveCamera, Scene } from 'three'
import { wardrobeList } from '../../src/cast.js'
import { chorus } from '../../src/chorus.js'
import { dressFor } from '../../src/borough/footways/wardrobes.js'
import { omitEmpty } from '../../src/emptyBatches.js'

globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
const models = new Map(wardrobeList().map(([g, , id]) => [id, g]))
const c = chorus()
const pairs = new Map()
for (let face = 0; face < 24; face++) {
  for (let i = 0; i < 512; i++) {
    const body = dressFor(face, i * 23 + 90620)
    pairs.set(16000 + face * 32 + body, { face, body })
  }
}
assert(pairs.size > 275)
const list = [...pairs]
const sphere = new Sphere(),
  plane = new Frustum()
const eye = new Vector3(0, 1.7, 0)
let changes = 0,
  uploads = 0,
  swaps = 0,
  indices = 0
let n = 0
const actors = Array.from({ length: 48 }, (_, i) => {
  const a = new Mesh()
  a.userData.joints = Array.from({ length: 15 }, (_, joint) =>
    new Matrix4().makeTranslation(joint, i, i / 20),
  )
  a.userData.variation = new Vector4()
  a.position.set((i % 7) - 3.5, 0, -i / 2 - 0.031)
  return a
})
function check(row, src, hat) {
  const cut = src.userData.neck,
    face = hat.userData.neck
  const m = cut.indices
  const count = m + hat.index.count - face.indices
  assert.equal(row.ends.length, count)
  for (let i = 0; i < count; i++) {
    const q =
      i < m ? src.index.array[i] : hat.index.array[i - m + face.indices] + cut.vertices - face.vertices
    assert.equal(row.ends[i], row.start + q)
  }
  indices += count
  const vertices = cut.vertices + hat.attributes.position.count - face.vertices
  assert(vertices <= row.size)
  for (const [key, attr] of Object.entries(c.g.attributes)) {
    const stride = attr.itemSize
    const a = src.attributes[key].array,
      b = hat.attributes[key].array
    const offset = key === 'joint' ? row.slot * 16 : 0
    for (let i = 0; i < vertices * stride; i++) {
      const v = i < cut.vertices * stride ? a[i] : b[i + stride * (face.vertices - cut.vertices)]
      assert.equal(attr.array[row.start * stride + i], v + offset)
    }
  }
}
function fill(offset, supply, mirror) {
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i],
      [key, { face, body }] = list[(i + offset) % list.length]
    a.userData.glossContour = !!((i + mirror) & 1)
    a.geometry = models.get(body + 100)
    assert(
      c.assign(
        key,
        1,
        a,
        body === face ? null : models.get(face + 100),
        supply ? models.get(body) : null,
        !supply || body === face ? null : models.get(face),
      ),
    )
  }
  assert.equal(c.close(), actors.length)
  assert.equal(c.screen(eye, false, plane, sphere, true), 7)
  n++
}
function draw(bit, small) {
  c.select(bit, small)
  let sum = 0
  for (const row of c.rows) {
    if (!(row.mask & bit)) continue
    const tiny = small && (bit === 2 || row.subject.userData.glossContour) && row.contour.ends
    const wanted = tiny ? row.contour : row
    assert.equal(wanted.id, row.id)
    if (tiny) changes++
    const data = c.g.index.array.subarray(sum, sum + wanted.ends.length)
    assert.deepEqual(data, wanted.ends)
    sum += wanted.ends.length
  }
  assert.equal(c.g.drawRange.count, sum)
  const revision = c.g.index.version
  c.select(bit, small)
  assert.equal(c.g.index.version, revision)
}
for (let offset = 0; offset < list.length; offset += 48) {
  fill(offset, false, 0)
  draw(2, true)
  draw(1, false)
  fill(offset, true, 1)
  for (const r of c.rows) {
    if (!r.mask) continue
    const { face, body } = pairs.get(r.id)
    assert.equal(r.contour.slot, r.slot)
    assert.equal(r.contour.id, r.id)
    check(r.contour, models.get(body), models.get(face))
    uploads++
  }
  const copies = c.info.contours
  for (let i = 0; i < 6; i++) {
    fill(offset, true, i)
    draw(2, true)
    draw(4, false)
    draw(1, true)
    draw(1, false)
    draw(2, false)
    assert.equal(copies, c.info.contours)
  }
  for (const a of Object.values(c.g.attributes)) a.clearUpdateRanges()
}
assert.equal(c.info.rejected, 0)
assert(uploads >= pairs.size)
assert(changes > 2000)

const scene = new Scene()
const camera = new PerspectiveCamera()
const gate = { value: true }
const U = {}
for (const k of ['fast', 'casting', 'mirroring', 'detailCast', 'tramContours', 'crowdContours'])
  U[k] = { value: false }
const a = new Mesh(models.get(200)),
  b = new Mesh(models.get(201)),
  t = new Mesh(models.get(202))
a.userData.crowdContour = models.get(100)
b.userData.crowdContour = models.get(101)
t.userData.tramContour = models.get(102)
scene.add(a, b, t)
function original() {
  assert.equal(a.geometry.id, models.get(200).id)
  assert.equal(b.geometry.id, models.get(201).id)
  assert.equal(t.geometry.id, models.get(202).id)
}
scene.onAfterRender = original
omitEmpty(scene, gate, U)
for (let i = 0; i < 1024; i++) {
  gate.value = !!(i & 1)
  U.casting.value = !!(i & 2)
  U.fast.value = !!(i & 4)
  U.detailCast.value = !!(i & 8)
  U.mirroring.value = !(i & 2) && !!(i & 16)
  U.tramContours.value = !!(i & 32)
  U.crowdContours.value = !!(i & 64)
  b.userData.glossContour = !!(i & 128)
  a.visible = !!(i & 256)
  t.layers.set(+!!(i & 512))
  const sun = !!(i & 2) && !(i & 12)
  const aSmall = sun && a.visible && U.crowdContours.value
  const bSmall = (sun || (U.mirroring.value && b.userData.glossContour)) && U.crowdContours.value
  const tSmall = sun && !(i & 512) && U.tramContours.value
  scene.onBeforeRender(null, scene, camera, null)
  assert.equal(a.geometry.id, models.get(aSmall ? 100 : 200).id)
  assert.equal(b.geometry.id, models.get(bSmall ? 101 : 201).id)
  assert.equal(t.geometry.id, models.get(tSmall ? 102 : 202).id)
  swaps += +aSmall + +bSmall + +tSmall
  scene.onAfterRender(null, scene, camera)
  original()
}
assert(swaps > 100)
console.log({ pairs: pairs.size, uploads, changes, indices, swaps, frames: n, ...c.info })
