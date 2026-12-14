import assert from 'node:assert/strict'
import { logbook, memory } from '../src/logbook.js'
let blob = null
let limit = Infinity
const storage = () => ({
  getItem(key) {
    assert.equal(key, 'meridian.pos.1')
    return blob
  },
  setItem(key, value) {
    assert.equal(key, 'meridian.pos.1')
    if (value.length > limit) throw Error('Storage full')
    blob = value
  },
})
const seat = {
  x: 44,
  z: -132,
  yaw: 0.664,
  pitch: -0.11,
  alt: 0,
  name: 'Summit',
  rail: { line: 1, dir: -1, forward: 1.2, side: 0.773, seated: true, seatNumber: 22 },
}
const house = { x: 62, z: -24900, yaw: -2.3, pitch: 0.223, alt: 0, name: 'Laurel Lane', storey: 1 }
const balloon = {
  ...house,
  aerostat: { line: 507.63, age: 111.37, wind: 0.14, auto: -1, rate: -8.08, walk: 1.231, outside: true },
}
const blank = logbook(storage)
assert.equal(blank.current, undefined)
blob = JSON.stringify(house)
let book = logbook(storage)
assert.deepEqual(book.current, house)
book.add(seat)
const reference = structuredClone(seat)
seat.rail.seated = false
assert.deepEqual(book.current, reference)
book.add(seat)
book.add(house)
book.add(balloon)
book.add(balloon)
assert.deepEqual(book.items, [balloon, house, seat, reference])
book.pick(2)
assert.deepEqual(book.current, seat)
book.pick(-1)
book.pick(8)
assert.equal(book.index, 2)
const check = logbook(storage)
assert.equal(check.index, 0)
assert.deepEqual(check.items, book.items)
for (let i = 1; i <= 2500; i++) {
  check.add({ ...balloon, x: i, alt: i * 0.331 })
  assert.equal(check.current.x, i)
  assert(check.items.length <= memory)
  assert(!JSON.parse(blob).earlier.some((item) => 'earlier' in item))
}
assert(blob.length < 20000)
const loaded = logbook(storage)
assert.deepEqual(loaded.items, check.items)
assert.equal(loaded.items.length, 24)
assert.equal(loaded.items.at(-1).x, 2477)
console.log(
  '2,500 distinct saves and reload matched.',
  loaded.items.length,
  'latest positions in',
  blob.length,
  'characters.',
)
limit = 0
loaded.add(house)
assert.deepEqual(loaded.current, house)
assert(!loaded.durable)
assert.equal(logbook(storage).current.x, 2500)
limit = Infinity
loaded.add(reference)
assert(loaded.durable)
assert.deepEqual(logbook(storage).items[1], house)
for (const bad of ['{', 'false', '{}', '{"earlier":[null,{}]}', JSON.stringify({ ...seat, pitch: null })]) {
  blob = bad
  const empty = logbook(storage)
  assert.equal(empty.items.length, 0)
  empty.add(balloon)
  assert.deepEqual(logbook(storage).current, balloon)
}
const session = logbook(() => {
  throw Error('No access')
})
session.add(balloon)
session.add(reference)
assert(!session.durable)
session.pick(1)
assert.deepEqual(session.current, balloon)
console.log(
  'Single-save migration, frozen train seating, invalid saves, storage exhaustion and session-only saves passed.',
)
