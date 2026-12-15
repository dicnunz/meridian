import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { measure } from './gardens/shapes.js'
import { pavilionShapes } from '../src/borough/gardens/bandstand.js'
import { backline, barAt, vibGap, snare, ride, keyJoinery } from '../src/borough/gardens/stage.js'
import { chart, measureAt, tones } from '../src/borough/gardens/standards.js'
import { openBook, keyNames } from '../src/borough/gardens/setList.js'
import { phrase, nearStage, soundStages } from '../src/borough/gardens/swing.js'
import { concertPose, suit } from '../src/borough/gardens/playersClub.js'
import { citizen } from '../src/figure.js'
import { bell } from '../src/bell/survey.js'
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
for (let [key, build] of Object.entries({ ...pavilionShapes, ...backline })) {
  if (key === 'cables') measure((b, k) => build(b, k + 1), 2, [], key)
  else measure(build, 3, [], key)
}
const notes = []
measure((b) => keyJoinery(b, (e) => notes.push(e)), 1, [], 'working piano')
assert.equal(notes.length, 63)
assert.equal(notes.filter((e) => !e.black).length, 37)
for (let i = 0; i < notes.length; i++) {
  const { low, high, key, last } = notes[i]
  assert.equal(key, i + 36)
  assert(low < high && high < last)
}
const poses = Array.from({ length: 15 }, () => new Matrix4())
const wrist = new Vector3(),
  tmp = new Vector3()
const { abs, max, min } = Math
let total = 0,
  moves = 0,
  maxV = 0,
  maxD = 0,
  minWrist = 10
for (let id = 0; id < 2; id++) {
  for (let i = 0; i < 4; i++) {
    const [a, outfit] = suit(id, i)
    let count = []
    for (let k = 0; k < 3; k++) {
      const g = citizen(a, k, false, outfit)
      count.push(g.index.count / 3)
      for (let attr of Object.values(g.attributes)) assert(attr.array.every(Number.isFinite))
    }
    console.log('artist', id, i, ...count)
  }
  for (let listen of [false, true]) {
    const score = chart(id, listen),
      { events, length, sequence, sec } = score
    assert.equal(score.bars, listen ? 8 : 32)
    assert.equal(score.meter, id ? 3 : 4)
    assert(sequence.every((name) => tones(name).length >= 3))
    const hits = []
    let start = 0
    for (let i = 0; start < length * 3; i++) {
      const stop = min(length * 3, start + [0.021, 0.113, 0.069, 0.619][i % 4])
      phrase(events, length, start, stop, (e, t) => hits.push(t))
      start = stop
    }
    assert.equal(hits.length, 3 * events.length)
    for (let i = 1; i < hits.length; i++) assert(hits[i] >= hits[i - 1])
    for (let e of events) {
      assert(e.t >= 0 && e.t < length && e.hold > 0 && e.gain > 0)
      assert(e.key >= 24 && e.key <= 89)
      assert(Number.isFinite(e.detune + e.pan))
      concertPose(poses, e.voice, e.t, score)
      if (e.lane < 2) {
        const tip = tmp.set(0, -0.386, 0).applyMatrix4(poses[e.lane === 0 ? 14 : 11])
        const p = barAt(e.key)
        maxV = max(maxV, tip.distanceTo(wrist.set(p.x, p.y + 0.031, p.z + vibGap)))
      }
      if (e.voice === 3 && (e.lane === 4 || e.lane === 5)) {
        const k = e.lane === 4 ? 1 : 0
        const tip = tmp.set(0, -0.357, 0).applyMatrix4(poses[k === 1 ? 14 : 11])
        const p = k ? snare : ride
        maxD = max(maxD, tip.distanceTo(wrist.set(p[0] + (k ? -0.056 : 0.106), p[1] + 0.011, p[2] + 0.098)))
      }
      total++
    }
    for (let i = 0; i < length * 43; i++) {
      const t = i / 43
      const m = measureAt(score, t)
      assert.equal(m.bar, Math.floor(t / sec / score.meter))
      for (let j = 0; j < 4; j++) {
        concertPose(poses, j, t, score)
        for (let a of poses) assert(abs(a.determinant() - 1) < 0.0001)
        if (j === 0) for (let f of [11, 14]) minWrist = min(minWrist, tmp.setFromMatrixPosition(poses[f]).z)
        moves++
      }
    }
    console.log(score.title, listen, score.bars, score.events.length, 'notes', length.toFixed(4) + 's')
  }
}
console.log({ total, moves, maxV, maxD, minWrist })
assert(maxD < 0.00001 && maxV < 0.00001 && minWrist > 0.245)
const venue = { id: 0, x: -5, y: 0, z: 0 }
const step = openBook(venue)
let count = 0
step.strike = () => {
  count++
  return () => {
    count--
  }
}
assert.equal(step.song.length, chart(0, true).length)
step.t = step.song.length - 0.011
step.capture(true)
step.keydown('a', 0)
step.keydown('d', 4)
assert.equal(count, 2)
step.t += 0.271
step.capture(false)
assert.equal(count, 0)
assert.equal(step.take[0].t, 0)
assert(abs(step.take[0].hold - 0.271) < 1e-6)
let played = 0
phrase(step.take, step.song.length, 0, step.song.length * 2.001, () => played++)
assert.equal(played, 2)
let next = openBook(venue)
assert.equal(next.take.length, 2)
assert(!next.take[0].after)
next.erase()
assert.equal(next.take.length, 0)
next.undo()
assert.equal(next.take.length, 2)
next.switchPart(2)
assert.equal(openBook(venue).bits, 4)
assert.equal(openBook({ id: 1 }).take.length, 0)
soundStages({ venues: [venue] })
assert.equal(nearStage({ yaw: 0 }, { ...bell, y: 0 }).id, 0)
assert.equal(nearStage({ yaw: 0 }, { ...bell, y: 79 }), undefined)
assert.equal(nearStage({ pastime: { jazz: step } }, {}).session, step)
console.log('Passed', keyNames.length, 'keys')
