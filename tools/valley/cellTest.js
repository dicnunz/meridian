// Verify the added weather channel against the direct periodic sphere
// distance, including edge and corner sites. No graphics context needed.
import assert from 'node:assert/strict'
import { cells } from '../../src/valley/cells.js'
const side = 128,
  size = side ** 3
const { abs, min, max, floor, round, sqrt, imul } = Math
const sites = []
let state = 3390121
function next() {
  state = (imul(state, 1664525) + 1013904223) >>> 0
  return state / 4294967296
}
for (let i = 0; i < 9 ** 3; i++) {
  const xyz = [i % 9, floor(i / 9) % 9, floor(i / 81)].map(
    (x) => (x + 0.026 + 0.948 * next()) * (128 / 9),
  )
  const radius = (0.826 + 0.183 * next()) * (128 / 9)
  sites.push([...xyz, 1 / (radius * radius)])
}
const delta = (x) => x - side * round(x / side)
const dist = (x) => delta(x) ** 2
function direct(x, y, z) {
  let most = 0
  for (let k = 0; k < sites.length; k++) {
    const a = sites[k]
    const d = dist(x - a[0]) + dist(y - a[1]) + dist(z - a[2])
    most = max(most, 1 - d * a[3])
  }
  return round(most * 255)
}
const start = new Uint8Array(4 * size)
for (let i = 0; i < start.length; i++) start[i] = ((i + 13417) * 74627) & 255
const data = start.slice(),
  t0 = performance.now()
assert.equal(cells(data), data)
const elapsed = performance.now() - t0
let total = 0,
  square = 0,
  smallest = 255,
  largest = 0
let error = 0,
  tested = 0
for (let k = 0; k < size; k++) {
  for (let i = 0; i < 3; i++) assert.equal(start[4 * k + i], data[4 * k + i])
  const b = data[4 * k + 3]
  total += b
  square += b * b
  smallest = min(smallest, b)
  largest = max(largest, b)
}
function probe(x, y, z) {
  const sample = data[4 * (((z & 127) * 128 + (y & 127)) * 128 + (x & 127)) + 3]
  const value = direct(x, y, z)
  error = max(error, abs(sample - value))
  tested++
}
for (let i = 0; i < 872; i++) {
  const a = floor(next() * side),
    b = floor(next() * side),
    c = floor(next() * side)
  probe(a, b, c)
  for (const edge of [-1, 0, 127, 128]) {
    probe(a, edge, b)
    probe(edge, a, b)
    probe(a, b, edge)
  }
}
for (const x of [-1, 0, 1, 126, 127, 128])
  for (const y of [-1, 0, 1, 126, 127, 128]) for (const z of [-1, 0, 1, 126, 127, 128]) probe(x, y, z)
const mean = total / size / 255,
  sigma = sqrt(square / size / 255 ** 2 - mean ** 2)
assert.deepEqual(cells(data.slice()), data)
console.log({ elapsed, size, mean, sigma, smallest, largest, error, tested })
assert.equal(error, 0)
assert(mean > 0.62 && mean < 0.68 && sigma > 0.17 && sigma < 0.24)
assert.equal(largest, 255)
assert.equal(smallest, 0)
