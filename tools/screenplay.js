// Verify every lens and the projected outline of each luminous
// sculpture in the 1080p sequence and two narrow, upright viewports.
import assert from 'node:assert/strict'
import { Euler, Matrix4 } from 'three'
import './wheelRig.js'
import { compose, duration, scenes, span, tourFov } from '../src/hours.js'
import { surveyWorld } from './outingSetup.js'
import { airspace } from '../src/nocturne/venues.js'
import { terraces } from '../src/borough/guides/gardens.js'
import { crossing } from '../src/nocturne/crossing.js'
import { medusae } from '../src/nocturne/medusae.js'
import { shuttleCycle, displayRun } from '../src/bell/yard/exhibition.js'
import { daylight } from '../src/bell/yard/running.js'
import { book, concert, setList } from '../src/bell/song/score.js'
import { chart, measureAt, performanceTime } from '../src/borough/gardens/standards.js'
import { bell } from '../src/bell/survey.js'
const { min, max, hypot, abs, sin, cos } = Math
const { places } = surveyWorld(process.argv[2], process.argv[3] || null)
const focus = places.venues[0]
assert.equal(focus.s.p.id, 23)
const actor = { model: 5 },
  settings = {}
assert.equal(duration, 125)
const euler = new Euler(),
  matrix = new Matrix4()
const venues = terraces.map(airspace)
const skies = [crossing(), medusae()]
let active = 0,
  probed = 0
const test = [
  [16 / 9, 'movie'],
  [390 / 844, 'phone'],
  [360 / 881, 'tall'],
]
const frames = new Map()
const p = {}
for (let i = 0; i < scenes.length; i++) {
  let old
  for (let j = 0; j < span * 60; j++) {
    const u = j / (span * 60)
    const sec = (i + u) * span
    assert.equal(compose(sec, settings, actor), i)
    const { x, y, z, pitch, yaw, roll, takeTime } = actor
    assert([x, y, z, pitch, yaw, roll, takeTime, settings.fov, settings.hour].every(Number.isFinite))
    if (old) {
      const speed = hypot(x - old[0], y - old[1], z - old[2]) * 60
      const drift = (a) => 2 * abs(sin(a * 0.5))
      const spin = hypot(drift(yaw - old[3]), drift(pitch - old[4]), drift(roll - old[5])) * 60
      assert(speed < 310 && spin < 4.8, JSON.stringify({ i, j, speed, spin }))
      assert(takeTime >= old[6])
    }
    old = [x, y, z, yaw, pitch, roll, takeTime]
    active++
    if (i === 19) {
      assert(hypot(bell.x + focus.x - x, bell.z + focus.z - z) < 10)
      const bar = measureAt(chart(0), performanceTime(0, takeTime)).part
      assert(abs(bar - (12 + u * 2)) < 1e-6)
    }
    if (i < 20 || (i === 20 && u < 0.977) || j % 2 === 1) continue
    const e = matrix.makeRotationFromEuler(euler.set(pitch, -yaw, roll, 'YXZ')).elements
    const live = i === 24 ? [0, 1] : [i === 21 ? 1 : 0]
    for (let v of live) {
      const venue = venues[v]
      const pos = skies[v].step(takeTime + venue.shift)
      let top = -Infinity,
        bottom = Infinity,
        side = 0
      for (let k = 0; k < pos.length; k += 3) {
        venue.point(pos[k], pos[k + 1], pos[k + 2], p)
        const a = (p.x - x) / 15000
        const dx = (15000 - p.y) * sin(a)
        const dy = p.y - y + (15000 - p.y) * (1 - cos(a))
        const dz = p.z - z
        const depth = -(dx * e[8] + dy * e[9] + dz * e[10])
        assert(depth > 0)
        const across = (dx * e[0] + dy * e[1] + dz * e[2]) / depth
        const h = (dx * e[4] + dy * e[5] + dz * e[6]) / depth
        side = max(side, abs(across))
        top = max(top, h)
        bottom = min(bottom, h)
        probed++
      }
      for (let [aspect, label] of test) {
        const fov = tourFov(i, settings.fov, aspect)
        const h = 0.5 / Math.tan((fov * Math.PI) / 360)
        const id = i + ' ' + v + ' ' + label
        if (!frames.has(id)) frames.set(id, { i, v, label, top: 1, bottom: 1, side: 1, fov: 0 })
        const d = frames.get(id)
        d.top = min(d.top, 0.5 - h * top)
        d.bottom = min(d.bottom, 0.5 + h * bottom)
        d.side = min(d.side, 0.5 - (h * side) / aspect)
        d.fov = max(d.fov, fov)
      }
    }
  }
}
const margins = [...frames.values()]
console.table(
  margins.map((o) =>
    Object.fromEntries(Object.entries(o).map(([a, b]) => [a, typeof b === 'number' ? +b.toFixed(3) : b])),
  ),
)
let minGap = 10,
  last,
  run = 0,
  velocity = 0
for (let i = 0; i < Math.ceil(shuttleCycle * 600); i++) {
  const ride = displayRun(i / 600)
  const [a, b] = ride.train
  assert(ride.test.solved)
  const gap = daylight(a, b)
  minGap = min(minGap, gap)
  if (last) velocity = max(velocity, 600 * hypot(a[0] - last[0], a[1] - last[1]))
  last = a
  run++
}
assert(minGap >= 0.0029 && velocity < 0.48)
for (let i = 0; i < book.length; i++) {
  setList.index = i
  setList.origin = 478.193
  for (let n = 0; n < 100; n++) {
    compose(span * (8 + n * 0.01), settings, actor)
    const { song, position } = concert(actor.takeTime)
    assert.equal(song, book[0])
    assert(abs(position - (song.bars[2] + (song.bars[4] - song.bars[2]) * n * 0.01)) < 1e-6)
  }
}
console.log({ run, minGap, velocity, active, probed })
for (let o of margins) assert(min(o.top, o.side, o.bottom) > 0.017, JSON.stringify(o))
