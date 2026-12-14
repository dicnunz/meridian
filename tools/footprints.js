// Test the contact decisions independently of the renderer, including
// the exact chart boundary and a stress sequence well over the cache size.
import * as T from 'three'
import fs from 'node:fs'
import assert from 'node:assert/strict'
import { ground, wrap, C, homeZ, setHeightMap } from '../src/land.js'
import { hikePose, advanceHiker, faceTrail } from '../src/hiking.js'
import { tread, treadAt, erasePrints, traceLength, imprintCount, shoeMarks } from '../src/footfall.js'
setHeightMap(fs.readFileSync(process.argv[2] || '/tmp/heights'))
const buffer = Array.from({ length: imprintCount }, () => new T.Vector4())
const box = new T.Vector4(),
  joints = Array.from({ length: 15 }, () => new T.Matrix4())
const p = {
  mode: 'walk',
  x: 0,
  z: 0,
  yaw: 0,
  pitch: 0,
  rainLevel: 0,
  impact: 0,
  sheltered: false,
  vy: 0,
  now: 0,
}
const place = (x, z) => {
  p.x = wrap(x)
  p.z = z
  p.y = ground(x, z) + 1.72
}
for (let [x, z, material, id] of [
  [-35150, 9235, 'snow', 1],
  [72, -25776, 'sand', 2],
  [7, -25187, 'gravel', 3],
  [0, homeZ, 'road', 4],
  [60, -25190, 'grass', 5],
  [100, homeZ - 630, 'wood', 0],
]) {
  place(x, z)
  faceTrail(p)
  assert.equal(treadAt(p, x, z), material)
  p.rainLevel = material === 'road' ? 1 : 0
  erasePrints()
  tread(p, 1, 0, 0, 3)
  assert.equal(p.contactStep.kind, id)
  const n = shoeMarks(p, 0, buffer, box)
  if (!id) {
    assert.equal(n, 0)
    continue
  }
  assert.equal(n, 1)
  assert.equal(Math.floor(buffer[0].w), id)
  const first = buffer[0].w
  const end = p.contactStep.end
  assert.equal(shoeMarks(p, end * 0.75, buffer, box), 1)
  assert(buffer[0].w < first)
  assert.equal(shoeMarks(p, end + 0.1, buffer, box), 0)
}
p.soleWet = null
erasePrints()
let high = 0,
  steps = 0,
  directionError = 0
for (let speed of [1.5, 2.52, 3.45, 5.71, 7.8]) {
  for (let heading of [0, 0.271, 1.743, 3.17, -2.811]) {
    place(-35150, 9235)
    p.yaw = heading
    const h = faceTrail(p)
    h.speed = speed
    let last
    const sin = Math.sin(heading),
      cos = Math.cos(heading)
    for (let frame = 0; frame < 137; frame++) {
      const { x, z, impact } = p
      const dt = 1 / 78
      place(x + sin * speed * dt, z - cos * speed * dt)
      p.now += dt
      advanceHiker(p, x, z, dt)
      if (impact === p.impact) continue
      steps++
      const s = p.contactStep
      assert(s.serial === p.impact && s.time === p.now)
      if (last) assert.equal(s.side, -last.side)
      last = s
      // Recover the centre of the animated outsole in world coordinates.
      hikePose(joints, p, p.now)
      const u = new T.Vector3(0, -0.079, 0.067).applyMatrix4(joints[s.side > 0 ? 5 : 8])
      const dx = s.x - p.x + u.x * cos - u.z * sin
      const dz = s.z - p.z + u.x * sin + u.z * cos
      high = Math.max(high, Math.hypot(dx, dz))
      directionError = Math.max(directionError, Math.abs(s.angle - heading))
    }
  }
}
assert(high < 0.041 && steps > 100)
assert(directionError < 0.065)
const before = p.impact
for (let j = 0; j < 415; j++) {
  p.now += 1 / 60
  p.vy = j < 200 ? 1 : 0
  advanceHiker(p, p.x + (p.vy ? 0.05 : 0), p.z, 1 / 60)
}
assert.equal(before, p.impact)
erasePrints()
place(-35150, 9235)
p.sheltered = true
tread(p, 1, 0, 0, 3)
assert.equal(traceLength(), 0)
assert.equal(p.contactStep.groundType, 'wood')
p.sheltered = false
for (let j = 0; j < 1843; j++) {
  place(-35150 + (j % 239) * 0.139, 9235 + Math.sin(j * 0.04) * 4)
  p.now += 0.124
  tread(p, j % 2 ? 1 : -1, 0.35, 0.09, 5)
}
assert.equal(traceLength(), 1536)
for (let fast of [false, true]) {
  let n = shoeMarks(p, p.now, buffer, box, fast)
  assert.equal(n, fast ? 12 : imprintCount)
  let dist = 0
  for (let j = 0; j < n; j++) {
    const { x, y } = buffer[j]
    assert(x > box.x && x < box.z && y > box.y && y < box.w)
    assert(Math.hypot(x, y) >= dist)
    dist = Math.hypot(x, y)
  }
}
erasePrints()
p.rainLevel = 1
for (let z = 214; z < 5000; z++) {
  place(C / 2 - 0.002, z)
  if (ground(p.x, z) < 2.1) continue
  tread(p, 1, 0, 0, 3)
  if (traceLength()) break
}
assert.equal(shoeMarks({ x: -C / 2 + 0.005, z: p.z }, p.now, buffer, box), 1)
assert(Math.abs(buffer[0].x + 0.007) < 1e-6)
console.log({ steps, maxSoleErrorMetres: high, directionError, retention: 1536, boundary: buffer[0].x })
