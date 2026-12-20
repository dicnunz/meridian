// Measure the image margins on a phone, a laptop and a portrait frame
// at the same instant. The seats look through a bent world, so project
// independently through the full YXZ camera and cylindrical transform.
import assert from 'node:assert/strict'
import { Euler, Matrix4 } from 'three'
import { surveyWorld } from '../outingSetup.js'
import { airspace } from '../../src/nocturne/venues.js'
import { terraces } from '../../src/borough/guides/gardens.js'
import { crossing } from '../../src/nocturne/crossing.js'
import { medusae } from '../../src/nocturne/medusae.js'
import { gallery, views } from '../../src/nocturne/seat.js'
import { duration } from '../../src/nocturne/fleet.js'
import { bell } from '../../src/bell/survey.js'
const { min, max, cos, sin, abs, hypot } = Math
const { stock } = surveyWorld(process.argv[2], process.argv[3] || null)
const long = process.argv.includes('--full')
const variants = [
  [16 / 9, false, false],
  [844 / 390, true, false],
  [390 / 844, false, false],
  [1366 / 768, false, true],
  [16 / 9, false, false, true],
  [844 / 390, true, false, true],
  [390 / 844, false, false, true],
  [1366 / 768, false, true, true],
]
const data = []
let count = 0
for (let [i, v] of terraces.map(airspace).entries()) {
  const f = [crossing, medusae][i]()
  const b = new Float64Array(f.positions.length)
  const w = {}
  const bins = views.map(() =>
    variants.map(() => ({ top: 1, bottom: 1, side: 1, air: 1e6, camRange: 1e5, maxFov: 0 })),
  )
  // A padded rectangle covers each of the architectural volumes.
  const buildings = stock.map((block) => {
    const x = block.ring.map((p) => p[0] + bell.x),
      z = block.ring.map((p) => p[1] + bell.z)
    return { left: min(...x), right: max(...x), near: min(...z), far: max(...z), roof: block.top }
  })
  const matrix = new Matrix4(),
    euler = new Euler()
  const step = long ? 0.2 : 1.89
  for (let time = 0; time < duration; time += step) {
    const p = f.step(v.shift + time)
    for (let k = 0; k < p.length; k += 3) {
      v.point(p[k], p[k + 1], p[k + 2], w)
      b[k] = w.x
      b[k + 1] = w.y
      b[k + 2] = w.z
    }
    for (let seat = 0; seat < 4; seat++) {
      for (let [j, [aspect, short, clean, still = false]] of variants.entries()) {
        const m = bins[seat][j]
        const shot = gallery(v, p, time, seat, aspect, short, still, clean)
        const { eye, pitch, yaw, roll, fov } = shot
        assert([eye.x, eye.y, eye.z, pitch, yaw, roll, fov].every(Number.isFinite))
        const e = matrix.makeRotationFromEuler(euler.set(pitch, -yaw, roll, 'YXZ')).elements
        const sy = 0.5 / Math.tan((fov * Math.PI) / 360),
          sx = sy / aspect
        let up = 1,
          down = 1,
          side = 1
        if ((j === 0 || j === 4) && seat !== 0)
          for (let box of buildings) {
            const h = hypot(
              max(box.left - eye.x, 0, eye.x - box.right),
              max(box.near - eye.z, 0, eye.z - box.far),
              max(0, eye.y - box.roof),
            )
            m.air = min(m.air, h)
          }
        for (let k = 0; k < b.length; k += 3) {
          const a = (b[k] - eye.x) / 15000
          const x = (15000 - b[k + 1]) * sin(a)
          const y = b[k + 1] - eye.y + (15000 - b[k + 1]) * (1 - cos(a))
          const z = b[k + 2] - eye.z
          const d = -(e[8] * x + e[9] * y + e[10] * z)
          m.camRange = min(m.camRange, x * x + y * y + z * z)
          if (seat === 3 && k !== v.escort * 3) continue
          assert(d > 0)
          const u = (sx * (x * e[0] + y * e[1] + z * e[2])) / d
          const v0 = (sy * (x * e[4] + y * e[5] + z * e[6])) / d
          up = min(up, 0.5 - v0)
          down = min(down, 0.5 + v0)
          side = min(side, 0.5 - abs(u))
          count++
        }
        m.top = min(m.top, up)
        m.bottom = min(m.bottom, down)
        m.side = min(m.side, side)
        m.maxFov = max(m.maxFov, fov)
      }
    }
  }
  for (let [k, groups] of bins.entries())
    for (let [j, m] of groups.entries()) {
      data.push({
        i,
        view: views[k],
        variant: j,
        top: +m.top.toFixed(3),
        bottom: +m.bottom.toFixed(3),
        side: +m.side.toFixed(3),
        fov: +m.maxFov.toFixed(2),
        air: m.air === 1e6 ? null : +m.air.toFixed(2),
        range: +Math.sqrt(m.camRange).toFixed(3),
      })
    }
}
console.table(data)
console.log(count, 'projections')
for (let q of data) {
  assert(q.range > 0.43)
  if (q.air !== null) assert(q.air > 10.5)
  const variant = q.variant % 4
  const t = [0.127, 0.15, 0.2, 0.052][variant]
  const b = [0.239, 0.293, 0.26, 0.06][variant]
  assert(q.side >= 0.049 && q.top >= t && q.bottom >= b, JSON.stringify(q))
}
