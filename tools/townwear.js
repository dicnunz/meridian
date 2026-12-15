import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { dressingRoom, colours, prints, cuts, fit, fittingKey } from '../src/closet.js'
import { tailored } from '../src/townwear.js'
import { garment } from '../src/cast.js'

globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
let data = null
const storage = () => ({
  getItem: () => data,
  setItem: (_, v) => {
    data = v
  },
})
const bad = dressingRoom(() => {
  throw Error('blocked')
})
const first = fit(bad.copy(), { kind: 'checkShirt', variant: 53 })
assert.equal(bad.use(first), false)
assert.deepEqual(first.top, { cut: 1, fabric: 13 })
assert.deepEqual(bad.copy().top, first.top)
const base = { top: null, hat: null }
for (let raw of [
  '{',
  '{}',
  '{"top":{"cut":"1","fabric":5},"hat":{"kind":"straw","dye":33}}',
  '{"top":{"cut":23,"fabric":3},"hat":{"kind":"constructor","dye":1}}',
]) {
  data = raw
  assert.deepEqual(dressingRoom(storage).copy(), base)
}
const bare = tailored(base),
  survey = garment('traveller')
assert.deepEqual(bare.index.array, survey.index.array)
assert.deepEqual(bare.attributes.tint.array, survey.attributes.tint.array)
const inventory = dressingRoom(storage)
const keys = new Set()
const shots = []
for (let cut = 0; cut < cuts.length; cut++) {
  for (let fabric = 0; fabric < colours.length + prints.length; fabric++) {
    for (let k of [null, 'straw', 'fedora']) {
      const outfit = { top: { cut, fabric }, hat: k ? { kind: k, dye: fabric % 12 } : null }
      keys.add(fittingKey(outfit))
      const old = inventory.revision
      assert.ok(inventory.use(outfit))
      assert.equal(inventory.revision, old + 1)
      assert.deepEqual(dressingRoom(storage).copy(), outfit)
      if (fabric === 0 || fabric >= 12 || fabric % 5 === 3) shots.push(outfit)
    }
  }
}
assert.equal(keys.size, 192)
let peak = 0,
  tri = 0,
  max = 0
for (let d of [
  ...shots,
  { top: null, hat: { kind: 'straw', dye: 2 } },
  { top: null, hat: { kind: 'fedora', dye: 6 } },
]) {
  const g = tailored(d)
  let scale = 0
  const { joint, tint, position, alternate } = g.attributes
  for (let a of Object.values(g.attributes)) {
    assert.equal(a.count, position.count)
    for (let v of a.array) assert.ok(Number.isFinite(v))
    scale += a.array.byteLength
  }
  peak = Math.max(peak, position.count)
  tri = Math.max(tri, g.index.count / 3)
  max = Math.max(max, scale)
  assert.ok(g.index.array.every((x) => x >= 0 && x < position.count))
  assert.ok(joint.array.every((x) => x >= 0 && x <= 14))
  if (d.top) {
    let thread = 0
    for (let i = 0; i < position.count; i++) {
      const code = tint.getW(i)
      if (code >= 18) {
        assert.equal(code, 18 + Math.max(0, d.top.fabric - 11))
        thread++
      }
      if (code >= 15) assert.ok(alternate.getW(i) >= 0 && alternate.getW(i) < 15)
    }
    assert.ok(thread > 500)
  }
  g.dispose()
}
console.log({ saved: keys.size, physical: shots.length + 2, peak, tri, max })
