// Verify the actual pilot lens in moving hull space at the beginning,
// reversal and end of the change. Sample the transition under both
// hands of the helm. Test extreme orbit angles across the yaw wrap.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3, Euler, Quaternion } from 'three'
import { setHeightMap, piers } from '../../../src/land.js'
import { elevation, otherSide } from '../../../src/valley/keel/lookout.js'
import { pilotView, helmHub } from '../../../src/helmPose.js'
import { pilotAction } from '../../../src/valley/keel/boarding.js'
import { launchPoint } from '../../../src/valley/keel/pontoons.js'
import { support } from '../../../src/swell.js'
setHeightMap(readFileSync(process.argv[2]))
const { max, min, PI, sin, cos } = Math
const camera = new PerspectiveCamera()
const boat = { position: new Vector3(), quaternion: new Quaternion() }
const head = new Vector3(helmHub[0], 1.69, 0.184)
const eye = new Vector3(),
  q = camera.quaternion
const old = new Vector3(),
  facing = new Quaternion(),
  base = new Euler(0, 0, 0, 'YXZ')
const rel = new Vector3(),
  centre = new Vector3(),
  inverse = new Quaternion()
let trials = 0,
  reversals = 0,
  samples = 0,
  closest = 10,
  reach = 0,
  spin = 0,
  diff = 0,
  angle = 0,
  minimum = 5
let worst,
  peak,
  discontinuity,
  quick,
  guard = Infinity
for (const d of piers) {
  const site = launchPoint(d)
  for (const id of [0, 1])
    for (const aspect of [9 / 16, 16 / 9, 2.21])
      for (const t of [-1, 0, 1])
        for (const a of [-0.98, -0.23, 0, 0.62, 0.991])
          for (const slope of [-1.21, -0.69, -0.193, 0.16]) {
            const b = { view: !!id, pitch: 0 }
            const start = 8.711
            const p = {
              mode: 'boat',
              boat: b,
              heading: d.yaw,
              yaw: d.yaw + a * (id ? PI : 1),
              pitch: slope,
              zoom: 1,
              x: site.x,
              z: site.z,
              bob: 0,
              roll: 0,
              v: t ? 12.13 : 0,
              now: start,
              storm: 1,
            }
            camera.aspect = aspect
            camera.fov = aspect > 2 ? 79 : 63
            function measure() {
              const pose = pilotAction(p, p.now)
              pilotView(p, boat, eye, camera, pose.sight)
              assert(Number.isFinite(eye.length() + q.w))
              minimum = min(eye.y, minimum)
              centre.copy(head).applyQuaternion(boat.quaternion).add(boat.position)
              rel.subVectors(centre, eye).applyQuaternion(inverse.copy(q).invert())
              if (pose.sight > 0.181 && pose.sight < 0.189) {
                // No part of the head can be revealed at the visibility switch.
                const h = Math.tan((camera.fov * PI) / 360),
                  w = h * camera.aspect
                const margin = max(
                  rel.z,
                  (Math.abs(rel.y) + rel.z * h) / Math.hypot(1, h),
                  (Math.abs(rel.x) + rel.z * w) / Math.hypot(1, w),
                )
                guard = min(guard, margin)
              }
              if (pose.view) {
                if (closest > rel.length())
                  worst = { site, id, t, a, slope, aspect, u: pose.sight, at: rel.toArray() }
                closest = min(closest, rel.length())
              }
              samples++
            }
            function check() {
              old.copy(eye)
              facing.copy(q)
              otherSide(p)
              measure()
              const mismatch = old.distanceTo(eye)
              if (mismatch > diff)
                discontinuity = {
                  site,
                  id,
                  a,
                  t,
                  slope,
                  aspect,
                  heading: p.heading,
                  orbit: b.outlook,
                  first: old.toArray(),
                  after: eye.toArray(),
                }
              diff = max(diff, mismatch)
              angle = max(angle, facing.angleTo(q))
            }
            function tick(u) {
              p.now = start + u
              p.heading = d.yaw + t * 0.259 * u
              p.x = site.x + p.v * sin(p.heading) * u
              p.z = site.z - p.v * cos(p.heading) * u
              const h = support(p.x, p.z, p.heading, p.now, p.storm)
              b.pitch = h.pitch
              p.bob = h.lift
              p.roll = h.heel
              boat.position.set(p.x, h.lift, p.z)
              boat.quaternion.setFromEuler(base.set(h.pitch, -p.heading, h.heel))
            }
            tick(0)
            measure()
            check()
            assert(b.outlook)
            const span = b.outlook.span,
              length = Math.ceil(span * 60)
            for (let j = 0; j <= length; j++) {
              old.copy(eye)
              facing.copy(q)
              const yaw = p.yaw - p.heading
              tick((j / length) * span)
              p.yaw = p.heading + yaw
              measure()
              if (j) {
                if (eye.distanceTo(old) > reach)
                  peak = {
                    id,
                    a,
                    t,
                    slope,
                    aspect,
                    j,
                    heading: p.heading,
                    orbit: b.outlook,
                    first: old.toArray(),
                    after: eye.toArray(),
                  }
                reach = max(reach, eye.distanceTo(old))
                if (facing.angleTo(q) > spin)
                  quick = {
                    id,
                    a,
                    t,
                    slope,
                    aspect,
                    j,
                    heading: p.heading,
                    orbit: b.outlook,
                    first: old.toArray(),
                    after: eye.toArray(),
                  }
                spin = max(spin, facing.angleTo(q))
              }
              if (j % 9 === 2 && j < length) {
                check()
                check()
                reversals++
              }
            }
            assert(elevation(p, p.now + 0.001) === 1 - id)
            otherSide(p, true)
            assert.equal(b.outlook, null)
            assert.equal(elevation(p, p.now), id)
            trials++
          }
}
console.log(
  JSON.stringify({
    trials,
    reversals,
    samples,
    closest,
    reach,
    spin,
    diff,
    angle,
    minimum,
    guard,
    worst,
    peak,
    quick,
    discontinuity,
  }),
)
assert(diff < 1e-7 && angle < 1e-6)
assert(closest > 0.222 && minimum > 0.36)
assert(guard > 0.212 && Number.isFinite(guard) && reach < 1.3 && spin < 0.24)
