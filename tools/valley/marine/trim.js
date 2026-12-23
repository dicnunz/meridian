import { stepAboard, embarkView, harbourShift } from '../../../src/valley/keel/boarding.js'
import { piers } from '../../../src/land.js'
import { pontoon, launchPoint } from '../../../src/valley/keel/pontoons.js'
import { seatEye } from '../../../src/helmPose.js'
import { Vector3, Euler, Quaternion } from 'three'
import assert from 'node:assert/strict'
const { PI, abs, hypot, min, max } = Math
const q = new Quaternion(),
  target = new Quaternion(),
  base = new Quaternion(),
  prior = new Quaternion()
const start = new Vector3(),
  eye = new Vector3(),
  prev = new Vector3(),
  offset = new Vector3(),
  rot = new Euler(0, 0, 0, 'YXZ')
let frames = 0,
  spin = 0,
  big = 0,
  bbig = 0,
  danger = 0,
  maxStep = 0,
  worst,
  shortest = 10
for (const d of piers)
  for (const hz of [30, 60, 120])
    for (const [s, r] of [
      [43, 0],
      [46.25, -2.33],
      [49.91, 0.22],
    ]) {
      for (let j = -18; j < 18; j++)
        for (let pitch of [-0.98, -0.01, 0.7]) {
          const from = pontoon(d, s, r),
            to = launchPoint(d)
          const p = { ...from, mode: 'walk', y: 2.76, yaw: (j * PI) / 18 + d.yaw, pitch, roll: 0, now: 1 }
          const view = embarkView(),
            camera = { quaternion: q }
          eye.set(from.x, 2.76, from.z)
          q.setFromEuler(rot.set(p.pitch, -p.yaw, 0))
          view(p, 1, eye, camera)
          stepAboard(p, d)
          const span = p.slip.span
          Object.assign(p, to, {
            mode: 'boat',
            yaw: d.yaw,
            heading: d.yaw,
            pitch: -0.124,
            boat: {},
            y: 1.69,
          })
          for (let i = 0; i <= Math.ceil(span * hz); i++) {
            prior.copy(q)
            prev.copy(eye)
            p.now = 1 + i / hz
            harbourShift(p, p.now)
            base.setFromEuler(rot.set(p.boat.pitch, -p.heading, p.roll))
            eye
              .set(...seatEye)
              .applyQuaternion(base)
              .add(start.set(to.x, p.bob, to.z))
            q.copy(base).multiply(target.setFromEuler(rot.set(p.pitch, 0, 0)))
            view(p, p.now, eye, camera)
            const turn = prior.angleTo(q) * hz
            if (turn > spin) {
              spin = turn
              worst = { hz, s, r, j, pitch, t: i / hz, span }
            }
            maxStep = max(maxStep, eye.distanceTo(prev) * hz)
            const v = offset.copy(eye).sub(start).applyQuaternion(base.invert())
            // The closest topside during a step is the after pulpit or
            // crown of the simulated helm, at most 1.47 m above the water.
            shortest = min(shortest, v.y - 1.47)
            if (v.y < 1.534) danger++
            if (turn > 6.44) big++
            if (turn > 11) bbig++
            frames++
          }
        }
    }
console.log({ frames, spin, worst, maxStep, shortest, danger, big, bbig })
assert(Number.isFinite(maxStep) && !danger && spin < 8.65)
