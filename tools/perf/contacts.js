// Compare every colliding shape, in floor-solving order. Include a guard
// band crossing, teleports, same-length replacement, clipped corners and
// rotations which are not exactly orthonormal.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { rng, setHeightMap } from '../../src/land.js'
import { settlement } from '../../src/settlement.js'
import { contact } from '../../src/batch.js'
import { nearbyBounds } from '../../src/nearbyBounds.js'

setHeightMap(readFileSync(process.argv[2]))
const next = rng(239741)
let hits = 0,
  probes = 0,
  full = 0,
  reduced = 0
function verify(list, samples) {
  const { select, reset } = nearbyBounds(list)
  const test = (x, z, pad) => {
    const near = select(x, z, pad)
    const touches = (b) => contact(b, x, z, pad)
    const truth = list.filter(touches)
    const trial = near.filter(touches)
    assert.equal(trial.length, truth.length)
    for (let j = 0; j < trial.length; j++) assert.equal(trial[j], truth[j])
    hits += truth.length
    probes++
    full += list.length
    reduced += near.length
  }
  for (let i = 0; i < samples; i++) {
    const box = list[Math.floor(next() * list.length)]
    const x = box[0] + (next() - 0.5) * box[3],
      z = box[2] + (next() - 0.5) * box[5]
    test(x, z, 0.2)
    test(x + 11.99, z - 12, 1.97)
    test(x - 12, z + 11.99, 0.01)
    test(x + 0.75, z - 0.31, 0.45)
    test(x + 2.003, z + 0.011, 2.01)
    test(x + 12.01, z, 0.32)
  }
  const a = list.at(0)
  if (list.length > 42) {
    test(a[0], a[2], 0)
    list[list.length - 1] = [a[0], 0, a[2], 0.35, 2, 0.25]
    reset()
    test(a[0], a[2], 0)
  }
}
const shapes = []
for (let i = 0; i < 1000; i++) {
  const r = next() * 7,
    scale = i % 503 === 0 ? 0 : 0.85 + next() * 0.3
  const b = [next() * 340 - 170, next() * 4, next() * 320 - 160, 0.05 + next() * 8, 2, 1 + next() * 5]
  if (i % 3 === 1) b.push(1)
  if (i % 3 === 0) b.push(Math.cos(r) * scale, Math.sin(r) * scale)
  shapes.push(b)
}
verify(shapes, 1800)
verify(shapes.slice(0, 25), 20)
for (const [i, j] of [
  [0, -16],
  [-15, 19],
  [26, 3],
  [-24, 6],
  [-12, -25],
]) {
  const parts = settlement(i, j, 2)
  const list = parts.flatMap(([g]) => g?.userData.bounds || [])
  assert(list.length > 1, 'Missing settlement ' + [i, j])
  verify(list, 320)
}
assert(hits > 1200)
assert(reduced < full * 0.4)
console.log({ probes, hits, full, reduced, share: reduced / full })
