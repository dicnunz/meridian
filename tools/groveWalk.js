import fs from 'node:fs'
import assert from 'node:assert/strict'
import { bell } from '../src/bell/survey.js'
import { setHeightMap } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import {
  dawn,
  prepareDawn,
  gardenWalk,
  scopeBases,
  shaft,
  dial,
  porch,
} from '../src/borough/dawn/design.js'
import { cushion, seats, occupied, gardenSeat, valve } from '../src/borough/dawn/grove.js'
import { eyepiece } from '../src/borough/dawn/panorama.js'
import { sunReader } from '../src/borough/dawn/hours.js'
import { interior } from '../src/borough/surveyor.js'

setHeightMap(fs.readFileSync(process.argv[2]))
prepareDawn(titles().stock)
const vacant = (x, z) => gardenWalk(bell.x + x, bell.z + z)
const p = { x: 0, y: dawn.top + 1.72, z: 0, deck: dawn, mode: 'walk' }
const N = 365,
  d = 0.111,
  x0 = 175,
  z0 = -62
const step = (i) => [x0 + (i % N) * d, z0 + Math.floor(i / N) * d]
const key = (x, z) => Math.round((x - x0) / d) + N * Math.round((z - z0) / d)
const marks = new Uint8Array(N * N)
let free = 0,
  all = 0
for (let i = 0; i < N * N; i++) {
  const pt = step(i)
  if (interior(dawn.ring, pt, 0.463)) all++
  if (vacant(...pt)) {
    marks[i] = 1
    free++
  }
}
let stack = [key(shaft[0] + 4.964, shaft[1])],
  reachable = 0
const testFor = []
let sit = new Set(),
  seen = new Set(),
  sun = 0,
  pump = 0
while (stack.length) {
  let id = stack.pop()
  if (marks[id] !== 1) continue
  reachable++
  marks[id] = 2
  const [x, z] = step(id)
  p.x = x + bell.x
  p.z = z + bell.z
  const chair = gardenSeat(p)
  const lens = eyepiece(p)
  const reader = sunReader(p)
  if (reader) sun++
  else if (Math.hypot(x - valve[0], z - valve[1]) < 1.9) pump++
  else if (chair) sit.add(chair.spot.index * 2 + chair.spot.side)
  else if (lens != null) seen.add(lens)
  for (const q of [id + 1, id - 1, id - N, id + N]) if (marks[q] === 1) stack.push(q)
}
const missing = []
for (let i = 0; i < seats.length; i++)
  for (let j of [0, 1]) if (!occupied(i, j) && !sit.has(2 * i + j)) missing.push([i, j])
const clashes = []
for (let i = 0; i < dawn.avoid.boxes.length; i++) {
  const b = dawn.avoid.boxes[i]
  for (let j = 0; j < i; j++) {
    const a = dawn.avoid.boxes[j]
    if (Math.hypot(b[2] - a[2], b[0] - a[0]) > Math.hypot(a[3], a[5]) + Math.hypot(b[3], b[5])) continue
    if ([i, j].some((k) => k >= dawn.avoid.boxes.length - 22 && k < dawn.avoid.boxes.length - 18)) continue
    const bounds = (a) =>
      a.length === 7
        ? [[a[0], a[2]]]
        : [-1, 0, 1].flatMap((t) =>
            [-1, 0, 1].map((s) => [
              a[0] + a[3] * a[6] * t + a[5] * a[7] * s,
              a[2] + a[5] * a[6] * s - a[3] * a[7] * t,
            ]),
          )
    for (let [x, z] of bounds(a)) {
      const r = a.length === 7 ? a[3] : 0
      const dx = x - b[0],
        dz = z - b[2]
      if (
        b.length === 7
          ? Math.hypot(dx, dz) < b[3] + r - 0.066
          : Math.abs(dx * b[6] - dz * b[7]) < b[3] + r - 0.065 &&
            Math.abs(dx * b[7] + dz * b[6]) < b[5] + r - 0.065
      ) {
        clashes.push([i, j, [a[0], a[2]], [b[0], b[2]]])
        break
      }
    }
  }
}
console.log(
  'Isolated',
  Array.from(marks.keys())
    .filter((i) => marks[i] === 1)
    .slice(0, 10)
    .map(step),
)
console.log({
  free,
  reachable,
  all,
  percent: reachable / free,
  sit: sit.size,
  seen,
  sun,
  pump,
  missing,
  clashes,
})
assert.equal(clashes.length, 0)
assert.equal(missing.length, 0)
assert.equal(seen.size, 4)
assert(sun > 20 && pump > 15)
assert(reachable / free > 0.997)
assert(gardenWalk(porch.x, porch.z))
for (let [x, z, a] of scopeBases) assert(vacant(x - 1.382 * Math.sin(a), z + 1.382 * Math.cos(a)))
for (let x = 178.1; x <= 188; x += 0.061) assert(vacant(x, shaft[1]))
for (let i = 0; i < 32; i++) {
  let a = (i * Math.PI) / 16
  assert(vacant(dial[0] + 2.21 * Math.sin(a), dial[1] + 2.21 * Math.cos(a)))
}
