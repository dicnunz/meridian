import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { bell, gardenLevel } from '../src/bell/survey.js'
import { stationMeshes } from '../src/bell/model.js'
import { openPaths, waypoint } from '../src/bell/routing.js'
import { gardenBlocked, precinct, relocate } from '../src/bell/clearance.js'
import { setHeightMap } from '../src/land.js'
import { walks, company, galleryFrames, atLucent, frameStudy, guide } from '../src/bell/lucent/walks.js'
import { counters, hallPt } from '../src/bell/market/address.js'
import { PerspectiveCamera } from 'three'
setHeightMap(readFileSync(process.argv[2]))
const parts = stationMeshes()
for (let [g, , t] of parts) precinct.register(relocate(g.userData.bounds || [], t.repeat))
openPaths(parts[0][2].nav)
const p = { mode: 'walk', now: 8.27, vy: 0 }
const camera = new PerspectiveCamera(60, 1.8, 0.023, 500)
let n = 0,
  steps = 0,
  hike = 0
function at(point) {
  p.x = bell.x + point[0]
  p.y = bell.top + point[1] + 1.72
  p.z = bell.z + point[2]
  p.pitch = p.yaw = 0
  p.now += 1.31
  assert(!gardenBlocked(p.x, p.y, p.z, 0.284), 'Bad viewpoint ' + point)
}
function aim(s, away = false) {
  const dx = s.subject[0] + bell.x - p.x,
    dz = s.subject[2] + bell.z - p.z
  p.yaw = Math.atan2(dx, -dz) + (away ? Math.PI : 0)
  p.pitch = Math.atan2(bell.top + s.subject[1] - p.y, Math.hypot(dx, dz))
  camera.rotation.set(p.pitch, -p.yaw, 0, 'YXZ')
  camera.updateMatrixWorld()
}
for (let [i, pt] of galleryFrames.entries()) {
  at(hallPt(counters.annex, pt[0], 0, -0.712))
  p.yaw = Math.PI / 2
  assert.equal(atLucent(p)?.print, i)
}
for (let [which, walk] of walks.entries()) {
  for (let scene of walk.scenes) {
    at(scene.point)
    for (let fov of [28, 57, 94])
      for (let aspect of [0.475, 1, 2.313]) {
        camera.fov = fov
        camera.aspect = aspect
        camera.updateProjectionMatrix()
        aim(scene)
        assert(frameStudy(p, scene, p, camera)?.aligned)
        aim(scene, true)
        assert(!frameStudy(p, scene, p, camera)?.aligned)
        n++
      }
  }
  at(company)
  assert(atLucent(p).club)
  for (let [index, target] of [...walk.scenes, null].entries()) {
    let point = target?.point || company
    let start = steps
    while (true) {
      const q = guide(p, { which, index }, p, camera)
      assert(Number.isFinite(q.angle))
      if (q.clue || q.delivered) break
      p.yaw += q.angle
      p.now += 0.0143
      let step = 0.0468
      p.x += Math.sin(p.yaw) * step
      p.z -= Math.cos(p.yaw) * step
      const last = p.y
      p.y = gardenLevel(p.x, p.z, p.y, bell.top) + 1.72
      hike += Math.abs(p.y - last)
      steps++
      if (steps - start > 2800 || gardenBlocked(p.x, p.y, p.z, 0.29))
        throw Error(
          'From ' +
            [p.x - bell.x, p.y - bell.top - 1.72, p.z - bell.z] +
            ' to ' +
            point +
            ' ' +
            JSON.stringify(q),
        )
    }
    console.log({
      walk: walk.key,
      index,
      location: [p.x - bell.x, p.y - bell.top - 1.72, p.z - bell.z].map((v) => +v.toFixed(3)),
      steps: steps - start,
    })
    if (target) {
      aim(target)
      assert(guide(p, { which, index }, p, camera)?.aligned)
    } else assert(atLucent(p).club)
  }
}
console.log({ n, steps, hike })
assert(steps > 0 && hike > 12)
