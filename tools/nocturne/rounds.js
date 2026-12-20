import { strict as assert } from 'node:assert'
import { playRound } from '../../src/nocturne/score.js'
import { decode, maxNotes, music, keyColour, strip } from '../../src/nocturne/music.js'

const { max, abs } = Math
const recorded = new Map()
const disk = () => ({
  getItem: (key) => recorded.get(key),
  setItem: (key, value) => recorded.set(key, value),
})
const closed = () => {
  throw Error('Storage disabled')
}
for (let id of [0, 1]) {
  const table = music(id)
  const { length, notes, lead, band } = table
  const colour = new Set()
  for (let i = 0; i < 8; i++) {
    const triplet = keyColour(i)
    assert(triplet.every((x) => x > 20 && x <= 255))
    colour.add(triplet.join())
  }
  assert.equal(colour.size, 8)
  assert.equal(notes.length, 8)
  for (let part of [lead, band]) {
    assert(part.length > 17)
    assert(part[0].t === 0)
    let prev = -1
    for (let q of part) {
      assert(q.t >= prev && q.t < length)
      prev = q.t
    }
  }
  for (let invalid of [
    null,
    {},
    [1],
    [[1, 11, 0.45]],
    [[2, 1, 0]],
    [[length, 1, 1]],
    [[length, -1, 0.1]],
    Array.from({ length: 164 }, (_, i) => [i / 27, 4, 0.7]),
  ]) {
    assert.equal(decode(JSON.stringify(invalid), length).length, 0)
  }
  const s = playRound(id, 714.249, disk)
  assert(s.theme && !s.recording && s.persistent && !s.armed)
  s.update(0.06)
  assert(s.cues.some((q) => q[2] > 0))
  s.arm()
  s.update(length + 2)
  assert(s.armed)
  s.arm()
  assert(!s.armed)
  let live = []
  s.play = (e) => live.push(e)
  s.arm()
  s.strike(-1)
  s.strike(4.1)
  s.strike(8)
  assert(!s.recording)
  for (let j = 0; j < 16; j++) {
    s.strike(j % 8, 0.79)
    if (j % 3 === 0) s.strike((j + 1) % 8)
    assert.equal(s.take.length, live.length)
    assert(!s.theme && s.recording)
    s.update(table.beat - (j === 15 ? 0.0001 : 0))
  }
  assert(s.recording)
  s.update(0.0002)
  assert(!s.recording && !s.armed)
  assert.equal(s.saved, 22)
  const capture = strip(s.take)
  const latest = s.last.slice()
  s.update(0.1)
  for (let k = 1; k < 12; k++) {
    for (let j = 0; j < 16; j++) {
      const t = s.elapsed
      for (let i = 0; i < 13; i++) s.update(table.beat / 13)
      assert.equal(s.take.length, 22)
      assert.equal(s.cues.length, 8)
      for (let i = 0; i < 8; i++) assert(Number.isFinite(s.last[i]) && s.last[i] <= s.elapsed + 0.00001)
      const x = s.progress()
      assert(x >= 0 && x <= 1)
    }
  }
  assert(latest.every((e, i) => s.last[i] - e >= 10 * length - 0.00001))
  assert.deepEqual(strip(s.take), capture)
  const persistent = playRound(id, 0, disk)
  assert.equal(persistent.take.length, 22)
  assert(!persistent.theme)
  // One layer may straddle the wrap. The delayed onset field keeps
  // the scheduler from sounding the musician's own first note twice.
  s.arm()
  const before = s.elapsed
  s.strike(1)
  const extra = s.take.find((e) => e.after > before)
  assert(extra && extra.after > before)
  s.arm()
  assert.equal(s.saved, 23)
  const prior = strip(s.take)
  s.clear()
  assert(s.canUndo())
  assert.equal(playRound(id, 0, disk).take.length, 0)
  s.clear()
  assert(!s.canUndo())
  assert.deepEqual(strip(s.take), prior)
  s.demo()
  assert(s.theme)
  s.update(length)
  s.stop()
  const end = s.elapsed
  s.update(1)
  assert.equal(s.elapsed, end)
  const temp = playRound(id, 0, closed)
  assert(!temp.persistent)
  temp.clear()
  temp.arm()
  temp.update(length - 0.0000001)
  temp.strike(7)
  temp.arm()
  assert.equal(playRound(id, 0, closed).take.length, 1)
  temp.arm()
  for (let k = 1; k < maxNotes; k++) {
    temp.strike(k % 8)
    temp.update(0.025)
  }
  assert(!temp.recording && temp.saved === maxNotes)
  temp.arm()
  assert(!temp.armed)
  temp.clear()
  temp.arm()
  temp.strike(id)
  temp.stop()
  assert.equal(playRound(id, 0, closed).take[0].key, id)
}
const first = playRound(0)
assert.equal(first.take[0].key, 0)
console.log(
  'Two independent four-bar loops. Arm, cancel, chord, loop, overdub, clear, undo, restore, limit, locked storage and last-sample seam passed.',
)
