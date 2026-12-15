import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { Vector3 } from 'three'
import { garment } from '../src/cast.js'
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const { attributes: g } = garment('traveller')
const vertex = new Vector3(),
  q = new Vector3()
const extrema = () => ({ max: -Infinity, points: 0 })
const byDigit = Array.from({ length: 5 }, () => ({
  wall: extrema(),
  handle: extrema(),
  foot: extrema(),
  saucer: extrema(),
}))
function insert(target, depth) {
  if (depth > target.max) {
    target.max = +depth.toFixed(3)
    target.where = vertex.toArray().map((x) => +x.toFixed(2))
  }
  if (depth > 0) target.points++
}
const handle = []
for (let i = 0; i <= 60; i++) {
  const a = (i * Math.PI) / 60
  const u = Math.sin(a),
    bow = Math.cos(a)
  handle.push([-45 - 34 * Math.pow(u, 0.903), 48 + 28.4 * bow + 5.6 * u * bow])
}
const X = new Vector3(1, 0, 0),
  o = new Vector3(-112, 51, -101)
let right = 0,
  both = 0,
  invalid = 0
for (let i = 0; i < g.joint.count; i++) {
  if (g.tint.getW(i) < 1.24 || g.tint.getW(i) > 1.3) continue
  const a = g.joint.getX(i)
  assert.ok(a === 11 || a === 14)
  assert.ok(g.uv.getY(i) >= 0 && g.uv.getY(i) <= 1)
  both++
  if (a !== 11) continue
  const details = byDigit[Math.floor(right / 520)]
  right++
  q.fromBufferAttribute(g.browDelta, i)
  if (Math.abs(q.length() - 1) > 0.014) invalid++
  vertex
    .fromBufferAttribute(g.position, i)
    .addScaledVector(q.fromBufferAttribute(g.partDelta, i), 0.113)
    .applyAxisAngle(X, -Math.PI * 0.5)
    .multiplyScalar(1000)
    .add(o)
  const { x, y, z } = vertex
  const r = Math.hypot(x, z)
  insert(details.wall, Math.min(y - 6, 91 - y, 45.2 - r))
  let contact = -Infinity
  for (let [a, b] of handle) contact = Math.max(contact, 6.25 - Math.hypot(x - a, y - b, z))
  insert(details.handle, contact)
  for (let j of [20, 76]) insert(details.foot, 8.7 - Math.hypot(x + 49.7, y - j, z))
  insert(details.saucer, Math.min(97 - r, Math.min(11.3, (r - 57) * 0.31) - y))
}
console.log({ both, right, invalid }, JSON.stringify(byDigit))
assert.equal(invalid, 0)
assert.equal(right, 2600)
// Allow up to a millimetre of compression in three pads. The remaining
// fingers close behind and below the handle, clear of the saucer.
for (const [i, q] of byDigit.entries()) {
  for (let item of [q.wall, q.foot, q.saucer]) assert.ok(item.max < 0)
  assert.ok(q.handle.max < 1)
  if (i >= 2) assert.ok(q.handle.max > 0)
}
