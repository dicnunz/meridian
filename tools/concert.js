import assert from 'node:assert/strict'
import { Vector3, Matrix4 } from 'three'
import { book, concert, touchKeys, manual, request, setList, strike } from '../src/bell/song/score.js'
import { bench, bars, upright, atPerformance } from '../src/bell/song/venue.js'
import { perform, mechanisms } from '../src/bell/song/performance.js'
import { bell } from '../src/bell/survey.js'
import { leads } from '../src/bell/market/library.js'
import { hallPt } from '../src/bell/market/address.js'
import { Slab } from '../src/bell/slab.js'
import { market } from '../src/bell/market/index.js'
import { hash } from '../src/land.js'
import { precinct, relocate } from '../src/bell/clearance.js'

let parts = [],
  instrument
market((type, tag = {}) => {
  const b = new Slab(tag)
  parts.push({ type, tag, b })
  return b
})
for (let { type, tag, b } of parts) {
  b.seal()
  if (type === 'keys') instrument = { g: b.build(), marks: tag.marks }
  precinct.register(relocate(b.bounds, tag.repeat))
}
const { g, marks } = instrument
let p = { mode: 'walk', x: bell.x, z: bell.z, y: bell.top + 1.72, now: 19.57, yaw: 0 }
const keys = mechanisms(g, marks)
assert.equal(marks.length, 96)
assert.equal(manual.length, 88)
assert.equal(manual.filter((q) => !q.black).length, 52)
let offset = 0,
  total = 0,
  fingers = 0,
  wrists = 0,
  last = 0
let wanted = new Float32Array(96)
const m = Array.from({ length: 15 }, () => new Matrix4())
const h = 0.984 + 0.034 * hash(17, 1, 751)
const w = h * (0.885 + 0.226 * hash(17, 42, 106))
const tip = new Vector3(),
  end = new Vector3()
let lateral = [],
  depth = [],
  height = [],
  middle = []
for (const song of book) {
  for (let { t, midi, span, hand, v } of song.events) {
    const time = offset + t + 0.007
    assert(Number.isFinite(time))
    assert(concert(time).song === song)
    assert(last <= time)
    last = time
    assert(span > 0 && span < 6 && v > 0 && v < 1.44)
    touchKeys(time, wanted)
    assert(wanted[midi - 21] > 0.899)
    const j = hand === 0 ? 12 : 9
    keys(p, time)
    perform(m, w, h, time)
    const key = manual[midi - 21]
    let index = marks[midi - 21][1]
    assert(g.attributes.position.getY(index) < (key.black ? 0.733 : 0.713))
    assert(
      Math.abs(tip.setFromMatrixPosition(m[j]).distanceTo(end.setFromMatrixPosition(m[j + 1])) - 0.303) <
        1e-6,
    )
    assert(
      Math.abs(
        tip.setFromMatrixPosition(m[j + 1]).distanceTo(end.setFromMatrixPosition(m[j + 2])) - 0.259,
      ) < 1e-6,
    )
    tip.set(0, -0.141, 0).applyMatrix4(m[j + 2])
    const x = -tip.x * w,
      z = 0.984 - tip.z * w,
      y = tip.y * h
    const ex = Math.abs(x - key.x)
    lateral.push(ex)
    if (!song.events.some((q) => q.hand === hand && Math.abs(t - q.t) < 0.144 && q.t !== t)) middle.push(ex)
    depth.push(z)
    height.push(y)
    total++
  }
  for (let t = 0.015; t <= song.duration; t += 1 / 120) {
    perform(m, w, h, t + offset)
    for (let j of [9, 10, 11, 12, 13, 14]) assert(m[j].elements.every(Number.isFinite))
    ++fingers
  }
  offset += song.duration
}
for (let arr of [lateral, middle, height, depth]) {
  arr.sort((a, b) => a - b)
  console.log(
    [arr[0], arr[Math.floor(arr.length / 2)], arr[Math.floor(arr.length * 0.9)], arr.at(-1)].map((x) =>
      Math.round(x * 1000),
    ),
  )
}
assert(lateral.at(-1) < 0.064)
assert(middle[Math.floor(middle.length * 0.9)] < 0.013)
assert(height[0] > 0.724 && height.at(-1) < 0.791)
assert(depth[0] > 0.382 && depth.at(-1) < 0.538)
for (let i = 0; i < 8; i++) {
  const t = offset + 3 * i
  strike(i, t)
  assert.equal(touchKeys(t + 0.014, wanted)[88 + i], 1)
  assert.equal(touchKeys(t + 0.722, wanted)[88 + i], 0)
}
let count = 0
function stand(fit, u, v, what) {
  const [x, h, z, t] = hallPt(fit, u, 0, v)
  assert(!precinct.test(x, 1.72, z, 0.292), [u, v, x, z])
  let a = atPerformance({ ...p, x: bell.x + x, z: bell.z + z, yaw: -t })
  if (what) assert.equal(a?.label, what)
  count++
}
for (let i = 0; i <= 80; i++) {
  stand(bars, -0.588 + 0.0147 * i, 0.832, 'Play chimes')
  stand(upright, -1.228 + 0.0264 * i, 1.802, 'Request a tune')
  stand(upright, -1.28 + 0.048 * i, -0.724)
  stand(upright, 2.824, -0.724 + 0.048 * i)
}
assert.equal(atPerformance({ ...p, ...leads.sonata }).label, 'Request a tune')
for (let n = 0; n < 5; n++) {
  let t = offset + 71.37 * n
  const i = concert(t).i
  const title = request(t)
  assert.equal(title, book[(i + 1) % book.length].title)
  assert.equal(concert(t + 0.061).song.title, title)
}
console.log({ w, h, total, fingers, count })
