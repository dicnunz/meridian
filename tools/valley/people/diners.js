// Measure interpersonal timing and joint continuity across dropped
// frames and around the turn handoff. Test in world time, not per actor.
import { seatPlan, dimensions, joints } from './seating.js'
import { hospitality } from '../../../src/valley/people/seated.js'
import { performanceAt } from '../../../src/expression.js'
import { Vector3, Vector4 } from 'three'
import assert from 'node:assert/strict'

const seats = seatPlan(process.argv[2])
const groups = new Map(),
  individuals = new Map()
const totals = new Map()
let speaking = 0,
  replies = 0,
  low = 0,
  high = 0,
  badCue = 0
let top = 0,
  conflict = 0,
  frames = 0,
  hands = 0,
  quiet = 0,
  drift = 0,
  root = 0,
  worst = null,
  quickest = 0
let m = joints(),
  face = new Vector4(),
  look = new Vector4(),
  v = new Vector3()
const hz = 36
for (let k = 0; k < hz * 78; k++) {
  const clock = k / hz + 0.00047
  for (let q of groups.values()) q.live = 0
  seats(clock, (name, table, x, z, a, t, num, pose) => {
    const { id, who, size } = dimensions(num, pose)
    const part = pose.exchange
    const index = name + '/' + who
    let p = individuals.get(index)
    if (!p)
      individuals.set(
        index,
        (p = { v: [new Vector3(), new Vector3()], first: !!part, say: 0, i: 0, angle: 0 }),
      )
    let q = groups.get(name)
    if (!q) {
      groups.set(name, (q = { live: 0, last: -1, count: new Set() }))
      const key = name.split(/\d/)[0]
      totals.set(key, (totals.get(key) || 0) + 1)
    }
    q.count.add(index)
    if (part) {
      if (part.speak > 0.001) {
        assert.equal(part.who, part.seat)
        if (q.last !== part.seat) {
          if (q.last >= 0) replies++
          q.last = part.seat
        }
        if (part.voice <= 0) badCue++
        speaking++
        p.say++
        q.live++
      } else if (part.who !== part.seat) {
        if (part.voice || part.hand || part.speak) badCue++
        if (part.offer === 0) low++
      }
      if (part.offer === 1) high++
    }
    if (part?.hand > 0.16) hands++
    hospitality(m, id, t, pose.look || 0, pose.role, size, pose.aboard, pose.counter, part, pose.atTable)
    performanceAt(face, look, who % 96563, t, 0.08, 0.12, 0.07, pose.role, 0.927, part)
    if (part) assert.equal(face.z, part.speak)
    for (let f of face) assert(f >= 0 && f <= 1)
    for (let f of look) assert(Number.isFinite(f))
    const aim = Math.atan2(m[2].elements[8], m[2].elements[10])
    top = Math.max(top, Math.abs(aim))
    for (let side of [0, 1]) {
      const j = 9 + side * 3
      v.set(0, -0.307, 0).applyMatrix4(m[j])
      drift = Math.max(
        drift,
        Math.hypot(...m[j + 1].elements.slice(12, 15).map((q, k) => q - v.getComponent(k))),
      )
      v.set(0, -0.26, 0).applyMatrix4(m[j + 1])
      drift = Math.max(
        drift,
        Math.hypot(...m[j + 2].elements.slice(12, 15).map((q, k) => q - v.getComponent(k))),
      )
      v.set(0, -0.136, 0).applyMatrix4(m[j + 2])
      if (p.i) {
        const value = v.distanceTo(p.v[side]) * hz
        if (value > root) {
          worst = { name, who, clock }
          root = value
        }
        quickest = Math.max(quickest, Math.abs(aim - p.angle) * hz)
      }
      p.v[side].copy(v)
    }
    p.angle = aim
    p.i++
    frames++
  })
  for (const q of groups.values()) {
    if (q.live > 1) conflict++
    if (!q.live && q.count.size > 1) quiet++
  }
}
const missed = [...individuals.entries()].filter(([key, p]) => p.first && !p.say).map(([key]) => key)
console.log({
  speaking,
  replies,
  low,
  high,
  badCue,
  areas: Object.fromEntries(totals),
  seats: individuals.size,
  circles: [...groups.values()].filter((p) => p.count.size > 1).length,
  frames,
  hands,
  quiet,
  drift,
  peakFingerSpeed: root,
  peakAngularSpeed: quickest,
  top,
  conflict,
  missed,
  worst,
})
assert.equal(badCue, 0)
assert(replies > 300 && low > 50000 && high > 7000)
assert.equal(conflict, 0)
assert.equal(missed.length, 0)
assert(drift < 1e-6)
assert(quiet > 0 && hands > 10000 && frames > 200000)
assert(top < 1.16)
assert(root < 3)
assert(quickest < 5)
