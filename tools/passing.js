import assert from 'node:assert/strict'
import { shift, wrap } from '../src/land.js'
import { neighbourhood } from '../src/passing.js'
import { setup } from './valley/road.js'

setup()

let miss,
  wait,
  crowd,
  samples = 0,
  min = Infinity,
  nearest = Infinity,
  lateral = 0,
  slow = 0,
  rate = 0,
  lag = 0,
  hiccups = 0
for (let axis of [0, 1])
  for (let dir of [-1, 1])
    for (let mode of ['walk', 'bike']) {
      for (let v of [7.25, 10.85, 15.3])
        for (let hz of [12, 30, 60]) {
          for (let action of ['cross', 'shoulder', 'stop', 'crossOther']) {
            const flow = neighbourhood((p, t, draw) => {
              for (let seed = 0; seed < 5; seed++) {
                const d = (t - 5) * v - seed * 9.72
                const z = axis ? dir * d : dir * 2.04
                const x = axis ? shift(z) - 2.12 * dir : dir * d
                const angle = axis
                  ? Math.atan2((shift(z + 1) - shift(z - 1)) * 0.5 * dir, dir)
                  : Math.PI * 0.5 * dir
                draw(
                  { x, z, d, speed: v, seed, angle, brake: false },
                  axis,
                  dir,
                  0,
                  0,
                  Math.hypot(p.x - x, p.z - z),
                )
              }
            })
            let prev = []
            const duration = 41
            const base = axis ? shift(0) - 2.12 * dir : dir * 2.04
            for (let j = 0; j < duration * hz; j++) {
              const t = j / hz
              const motion = (mode === 'walk' ? 1.67 : 4.23) * (action === 'crossOther' ? -1 : 1)
              const side =
                action === 'shoulder'
                  ? base + 1.93
                  : action === 'stop'
                    ? base + 0.141
                    : base + (t - 5) * motion
              const speed = action === 'shoulder' || action === 'stop' ? 0 : motion
              const p = {
                mode,
                x: axis ? side : 0,
                z: axis ? 0 : side,
                vx: axis ? speed : 0,
                vz: axis ? 0 : speed,
              }
              const poses = []
              flow(p, t, (v) => {
                let offset = axis ? v.x - shift(v.z) + 2.12 * dir : v.z - 2.04 * dir
                poses[v.seed] = { ...v, offset }
                const before = prev[v.seed]
                if (before) {
                  const advance = (v.d - before.d) * hz
                  if (advance < -0.001 || advance > 21.18) hiccups++
                  lateral = Math.max(lateral, Math.abs(offset - before.offset) * hz)
                  rate = Math.max(rate, advance)
                  if (v.brake) slow++
                }
                let along = Math.abs(axis ? p.z - v.z : p.x - v.x)
                let lat = Math.abs(axis ? v.x + shift(0) - shift(v.z) - p.x : v.z - p.z)
                if (along < 2.99 && lat < nearest) {
                  nearest = lat
                  miss = [axis, dir, mode, v.speed, hz, action, j, v.seed, along, lat]
                }
                if (j === duration * hz - 1 && v.speed * (t - 5) - v.seed * 9.72 - v.d > lag) {
                  lag = v.speed * (t - 5) - v.seed * 9.72 - v.d
                  wait = [axis, dir, mode, v.speed, hz, action, v.seed]
                }
                samples++
              })
              for (let k = 1; k < poses.length; k++)
                if (poses[k - 1].d - poses[k].d < min) {
                  min = poses[k - 1].d - poses[k].d
                  crowd = [axis, dir, mode, v, hz, action, j, k, min]
                }
              prev = poses
            }
          }
        }
    }
console.log({ samples, min, nearest, lateral, slow, rate, lag, hiccups, miss, crowd, wait })
assert(slow && min >= 6.56 && nearest > 1.4 && lateral < 1.82 && lag < 0.28 && !hiccups)
