import { strict as assert } from 'node:assert'
import { bell, stair } from '../src/bell/survey.js'
import { stationMeshes } from '../src/bell/model.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { lounge, guestSeat } from '../src/bell/market/seating.js'
import { seating, takeSeat, sitting, standUp } from '../src/roastery.js'
import { action } from '../src/bell/actions.js'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2]))
for (let [g, , t] of stationMeshes()) precinct.register(relocate(g.userData.bounds || [], t.repeat))
function reachable(level) {
  let step = 0.173,
    x0 = level ? 11.98 : 0,
    z0 = level ? 14.75 : 0
  let closed = new Map(),
    queue = [[0, 0]]
  for (let j = 0; j < queue.length; j++) {
    const [i, k] = queue[j],
      key = i * 8192 + k
    if (closed.has(key)) continue
    const x = x0 + i * step,
      z = z0 + k * step
    if (
      level
        ? x < 10.673 ||
          x >= 26.377 ||
          Math.abs(z) > 41.659 ||
          (x < 15.423 && Math.abs(z) > 16.592) ||
          (x < 15.423 && Math.abs(z) < 13.399)
        : Math.abs(x) > 28.4 || Math.abs(z) > 49.3
    )
      continue
    const good = !gardenBlocked(bell.x + x, bell.top + level + 1.72, bell.z + z, 0.298)
    closed.set(key, good)
    if (good) queue.push([i, k + 1], [i, k - 1], [i + 1, k], [i - 1, k])
  }
  return { closed, step, x0, z0 }
}
let failures = [],
  found = 0,
  reserved = 0,
  paths = 0
for (let h of [0, 6.24]) {
  let { closed, step, x0, z0 } = reachable(h)
  paths += closed.size
  console.log('level', h, closed.size)
  for (let [j, chair] of lounge.entries()) {
    let [x, y, z] = chair.fit
    if (y !== h) continue
    if (chair.reserved) {
      reserved++
      assert(!guestSeat({ x: bell.x + x, y: bell.top + y + 1.72, z: bell.z + z })?.reserved)
      continue
    }
    let pose = null
    for (let i = 0; i < 48; i++)
      for (let d of [0.73, 0.933, 1.224]) {
        let theta = (i * Math.PI) / 24,
          a = x + Math.sin(theta) * d,
          b = z + Math.cos(theta) * d
        if (!closed.get(Math.round((a - x0) / step) * 8192 + Math.round((b - z0) / step))) continue
        let p = {
          x: bell.x + a,
          y: bell.top + y + 1.72,
          z: bell.z + b,
          mode: 'walk',
          yaw: theta,
          pitch: -0.033,
          bob: 0.01,
        }
        if (gardenBlocked(p.x, p.y, p.z, 0.295) || action(p)) continue
        if (seating(p) === chair) pose = p
      }
    if (!pose) {
      failures.push([j, chair.fit])
      continue
    }
    let origin = { ...pose }
    assert(takeSeat(pose))
    for (let i = 0; i < 60; i++) sitting(pose, 1 / 60)
    for (let prop of ['x', 'y', 'z', 'yaw', 'pitch', 'heading', 'roll']) assert(Number.isFinite(pose[prop]))
    assert(Math.hypot(pose.x - bell.x - x, pose.z - bell.z - z, pose.y - bell.top - chair.spot.h) < 1e-6)
    standUp(pose)
    for (let prop of ['x', 'y', 'z', 'yaw', 'pitch']) assert.equal(pose[prop], origin[prop])
    found++
  }
}
console.log({ found, reserved, paths })
assert.deepEqual(failures, [])
