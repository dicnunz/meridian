import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, floor } from '../../src/land.js'
import { harbour, quay, harbourFloor } from '../../src/cays/book.js'
import { streets, wallAt } from '../../src/cays/lots.js'
import { waiting } from '../../src/cays/voices.js'
import { orbits, ephemeris } from '../../src/cays/almanac.js'
import { jet } from '../../src/cays/orrery.js'
import { seating, takeSeat, sitting } from '../../src/roastery.js'
import { carBlocks } from '../../src/carshare.js'
setHeightMap(readFileSync(process.argv[2]))
const { cos, sin, PI, abs, hypot, max, sqrt } = Math
const H = streets(),
  g = H.gardens,
  W = waiting()
let paths = 0,
  checks = 0,
  worst = 0,
  moons = 0,
  tableSeats = 0,
  free = 0,
  people = 0,
  eyes = 0
const obs = []
const same = (a, b) => assert(abs(a - b) < 1e-7, a + ' ≠ ' + b)
for (let j = 0; j <= 360 * 60; j++) {
  const t = j / 60
  orbits(g, t)
  for (let moon of g.satellites) {
    const d = g.dials[moon.code],
      a = ephemeris[moon.code][4]
    const dx = moon.x - d.x,
      dz = moon.z - d.z,
      h = moon.y - d.y
    const x = dx * d.c - dz * d.s
    const z = dx * d.s + dz * d.c
    const u = x * cos(a) + h * sin(a)
    const r = 1.761 + 0.351 * moon.which
    same(h * cos(a) - x * sin(a), 0)
    same(hypot(u, z), r)
    worst = max(worst, abs(moon.y - d.y))
    moons++
  }
}
assert.equal(g.basins.length, 7)
assert.equal(g.satellites.length, 13)
assert(worst < 1.22)
const total = sqrt((3.417 * 2) / 9.81)
for (let j = 0; j <= 360; j++) {
  const t = j / 360,
    s = t * total
  const [r, h] = jet(t)
  same(h, 3.156 + s * (0.736 / total) - 0.5 * 9.81 * s * s)
  same(r, 1.333 + 2.135 * t)
  assert(r < 3.84)
  if (j === 360) assert(h < 0.613)
}
for (let garden of g.basins) {
  const cx = harbour.x + garden.x,
    cz = harbour.z + garden.z
  for (let step = 0; step < 1024; step++) {
    const a = (step * PI) / 512
    for (let r of [5.417, 5.971]) {
      const x = cx + r * cos(a),
        z = cz + r * sin(a)
      assert(!wallAt(x, quay + 1.61, z, 0.421))
      assert.equal(harbourFloor(x, z), quay)
      paths++
    }
  }
  for (let side of [-1, 1])
    for (let k = 0; k < 123; k++) {
      const v = side * (6.021 + k * 0.129)
      assert(!wallAt(cx + v, quay + 1.61, cz, 0.655))
      assert(!wallAt(cx, quay + 1.61, cz + v, 0.641))
      paths += 2
    }
}
for (let seat of [...H.furniture, ...g.seats]) {
  const x = seat.x + harbour.x,
    z = seat.z + harbour.z
  assert(wallAt(x, quay + 1.686, z, 0.07))
  const seated = W.find((p) => hypot(x - p.x, z - p.z) < 0.457)
  let chosen
  for (let m = 0; m < 32; m++) {
    const a = (m * PI) / 16,
      r = 1.211
    const p = {
      mode: 'walk',
      x: x + r * cos(a),
      z: z + r * sin(a),
      y: quay + 1.68,
      heading: 0,
      yaw: -a,
      pitch: 0,
    }
    if (wallAt(p.x, p.y, p.z, 0.36) || carBlocks(p.x, p.y, p.z, 0.368) || floor(p.x, p.z) < quay - 0.05)
      continue
    const q = seating(p)?.spot
    checks++
    if (q?.quayside && q.x === seat.x && q.z === seat.z) {
      assert(!seated)
      chosen ??= p
    }
  }
  if (seated) {
    assert(!chosen)
    people++
    continue
  }
  if (!chosen) {
    obs.push([seat.code, seat.x, seat.z, seat.a])
    continue
  }
  const p = chosen
  const original = { ...p }
  assert(takeSeat(p))
  for (let k = 0; k < 68; k++) {
    sitting(p, 1 / 60)
    assert([p.x, p.y, p.z, p.yaw, p.pitch, p.roll].every(Number.isFinite))
    assert(p.y >= quay + 1.2)
    eyes++
  }
  same(p.x, x)
  same(p.z, z)
  assert.equal(p.cafeSeat.t, 1)
  if (seat.table) {
    const t = seat.table
    const dist = hypot(t.x - seat.x, t.z - seat.z)
    assert(dist > 0.926 && dist < 1.019)
    tableSeats++
  }
  assert(takeSeat(p))
  same(p.x, original.x)
  same(p.y, original.y)
  same(p.z, original.z)
  assert.equal(p.cafeSeat, null)
  free++
}
console.log({
  paths,
  checks,
  moons,
  worst,
  tableSeats,
  people,
  free,
  eyes,
  blocked: obs.length,
  sample: obs.slice(0, 9),
})
assert.equal(obs.length, 0)
assert.equal(people + free, H.furniture.length + g.seats.length)
