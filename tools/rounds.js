import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bell, gardenLevel } from '../src/bell/survey.js'
import { stationMeshes } from '../src/bell/model.js'
import { openPaths, routes } from '../src/bell/routing.js'
import { action } from '../src/bell/actions.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { leads } from '../src/bell/market/library.js'
import { packageStop, deliveryGuide, rounds, post, record } from '../src/bell/dispatch.js'
import { setHeightMap } from '../src/land.js'
import { messenger } from '../src/bell/parcelPose.js'
import { hikePose } from '../src/hiking.js'
import { Matrix4 } from 'three'
setHeightMap(readFileSync(process.argv[2]))
const parts = stationMeshes()
for (let [g, , t] of parts) precinct.register(relocate(g.userData.bounds || [], t.repeat))
const data = parts[0][2].nav
openPaths(data)
let edges = 0,
  distance = 0,
  vertical = 0,
  legs = 0
const p = { mode: 'walk', now: 8.27, vy: 0 }
const m = Array.from({ length: 15 }, () => new Matrix4())
const locate = () => [p.x - bell.x, p.y - bell.top - 1.72, p.z - bell.z].map((x) => x.toFixed(4))
function place(x, z, h = 0) {
  p.x = bell.x + x
  p.z = bell.z + z
  p.y = bell.top + h + 1.72
  p.pitch = 0
  p.yaw = 0
  p.now += 1.135
  assert(!gardenBlocked(p.x, p.y, p.z, 0.29), locate())
}
function submit(want) {
  const a = action(p)
  assert.equal(a?.label, want, [locate(), a?.label, want, packageStop(p)?.name])
  const message = a.use()
  assert(message)
}
function step() {
  const q = deliveryGuide(p)
  assert(q && Number.isFinite(q.angle + q.d))
  p.yaw += q.angle
  p.now += 0.015
  const length = 0.046
  p.x += Math.sin(p.yaw) * length
  p.z -= Math.cos(p.yaw) * length
  const before = p.y
  p.y = gardenLevel(p.x, p.z, p.y, bell.top) + 1.72
  if (gardenBlocked(p.x, p.y, p.z, 0.29)) {
    console.error('Barrier', locate(), q, p.courier)
    throw Error('invalid path')
  }
  assert(Math.abs(before - p.y) < 0.041, [before, p.y, locate()])
  distance += length
  vertical += Math.abs(before - p.y)
  edges++
}
for (let index = 0; index < rounds.length; index++) {
  place(leads.post.x - bell.x, leads.post.z - bell.z)
  submit('Take a round')
  assert.equal(index, p.courier.route)
  while (p.courier) {
    const start = edges
    let target = packageStop(p)
    for (let count = 0; count < 5100; count++) {
      p.now += 0.0001
      if (action(p)?.label === 'Deliver parcel') break
      step()
    }
    console.log(index, target.name, edges - start, locate())
    assert(edges - start < 5060)
    p.now += 0.603
    hikePose(m, p, p.now)
    let blocks = messenger(m, p, p.now, false)
    assert.equal(Object.keys(blocks).length, 3 - p.courier.leg)
    submit('Deliver parcel')
    legs++
  }
}
assert.equal(record(p).runs, rounds.length)
place(leads.post.x - bell.x, leads.post.z - bell.z)
submit('Take a round')
post(p, 'cancel')
assert(!p.courier)
assert.equal(record(p).runs, rounds.length)
assert(vertical > 5.7)
console.log({ legs, edges, vertical, distance, cells: data.cost.filter((a) => a).length })
