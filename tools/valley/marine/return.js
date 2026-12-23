// The stern may come in first. The orbit, final pull and step clear
// the windscreen and remain continuous for both handednesses.
import assert from 'node:assert/strict'
import { Quaternion, Vector3, Euler } from 'three'
import { piers } from '../../../src/land.js'
import { support } from '../../../src/swell.js'
import { seatEye } from '../../../src/helmPose.js'
import { launchPoint, landingPoint, pontoon, off, alongside } from '../../../src/valley/keel/pontoons.js'
import { embarkView, putIn, takeLine, harbourShift, bySlip } from '../../../src/valley/keel/boarding.js'

const { PI, hypot, cos, sin, max, min, abs } = Math
const at = new Euler(0, 0, 0, 'YXZ')
const eye = new Vector3(),
  heel = new Quaternion(),
  frame = new Quaternion()
const camera = { quaternion: new Quaternion() },
  q = camera.quaternion
const old = new Vector3(),
  prior = new Quaternion(),
  relative = new Vector3()
let frames = 0,
  runs = 0,
  spin = 0,
  walk = 0,
  arc = 0,
  minimum = 10,
  gap = 0,
  bad
for (const d of piers)
  for (const hz of [24, 30, 60, 90, 144]) {
    for (const outside of [true, false])
      for (const s of [-PI, 0])
        for (const h of [-1.29, -0.02, 0.991]) {
          for (let k = -12; k <= 12; k++) {
            const yaw = (k * PI) / 12,
              heading = d.yaw + s + h
            const pos = pontoon(d, alongside + 0.5 * k, off - 3)
            const time = 19.333 + 0.31 * k
            const lift = support(pos.x, pos.z, heading, time, 0.78)
            const p = {
              ...pos,
              y: 1.69,
              mode: 'boat',
              now: time,
              yaw: heading + yaw,
              heading,
              pitch: k % 2 ? -0.23 : 0.12,
              bob: lift.lift,
              roll: lift.heel,
              storm: 0.78,
              boat: { pitch: lift.pitch, view: outside, steer: 0, throttle: 0 },
            }
            const view = embarkView()
            const m = putIn(p, d, () => true)
            assert(m)
            frame.setFromEuler(at.set(lift.pitch, -heading, lift.heel))
            if (outside) {
              const dx = k % 3 ? 0.89 : 1
              eye.set(pos.x - sin(p.yaw) * 10 * dx, 3.7, pos.z + cos(p.yaw) * 10 * dx)
              q.setFromEuler(at.set(-0.28, -p.yaw, 0))
            } else {
              eye
                .set(...seatEye)
                .applyQuaternion(frame)
                .add(relative.set(p.x, p.bob, p.z))
              q.copy(frame).multiply(heel.setFromEuler(at.set(p.pitch, -yaw, 0)))
            }
            view(p, time, eye, camera)
            Object.assign(p, landingPoint(d), { y: 2.761, mode: 'walk', boat: null })
            takeLine(p, m)
            const last = Math.ceil(m.span * hz)
            for (let j = 0; j <= last; j++) {
              p.now = time + j / hz
              harbourShift(p, p.now)
              old.copy(eye)
              prior.copy(q)
              eye.set(p.x, p.y, p.z)
              q.setFromEuler(at.set(p.pitch, -p.yaw, 0))
              view(p, p.now, eye, camera)
              const rate = prior.angleTo(q) * hz
              if (rate > spin) {
                spin = rate
                bad = { hz, outside, s, h, k, j, span: m.span }
              }
              const d = old.distanceTo(eye)
              if (!j || j === last) gap = max(gap, d)
              if (outside) arc = max(arc, d * hz)
              else walk = max(walk, d * hz)
              const current = bySlip(p, p.now)
              const base = support(current.x, current.z, current.heading, p.now, 0.78)
              relative.copy(eye).sub(old.set(current.x, base.lift, current.z))
              relative.applyQuaternion(
                frame.setFromEuler(at.set(base.pitch, -current.heading, base.heel)).invert(),
              )
              if (abs(relative.x) < 1.03 && relative.z < 2.2 && relative.z > -3)
                minimum = min(minimum, relative.y - 1.55)
              frames++
            }
            runs++
          }
        }
  }
console.log({ frames, runs, spin, walk, arc, minimum, gap, bad })
assert(minimum > 0.046 && spin < 9.7 && gap < 0.04)
