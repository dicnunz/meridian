import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { setHeightMap, wrap } from '../src/land.js'
import { address } from '../src/parcels.js'
import { residence } from '../src/residence.js'
import { Batch } from '../src/batch.js'
import { takeSeat, standUp, sitting } from '../src/roastery.js'
import { swingBench, suspension, hasSwing, swingU, porchSeat, showSwing, rock } from '../src/veranda.js'
import { Vector4 } from 'three'
setHeightMap(readFileSync(process.argv[2]))
const variants = new Map()
let homes = 0,
  seats = 0,
  steps = 0,
  vertices = 0
let maximum = 0,
  sideways = 0,
  lo = 10,
  hi = 0,
  ceiling = 0
function at(h, v = 5.54, u = Math.sign(swingU(h.style)) * 0.81) {
  return {
    x: wrap(h.x - v * h.side),
    y: h.floor + 1.664,
    z: h.z + u * h.side,
    mode: 'walk',
    yaw: 0,
    pitch: -0.04,
  }
}
for (let i = -32; i < 32; i++)
  for (let j = -31; j < 32; j++)
    for (let r = -16; r <= 16; r++)
      for (let side of [-1, 1]) {
        const a = address(i, j, r, side)
        if (!a) continue
        homes++
        const h = residence(a),
          p = at(h)
        const seat = porchSeat(p)
        assert.equal(!!seat, hasSwing(h.style))
        if (!seat) continue
        seats++
        assert.equal(seat.c.name, h.name)
        assert.equal(seat.c.id, h.id)
        assert.equal(seat.c.side, h.side)
        assert(!porchSeat(at(h, 4.43, 1)) && !porchSeat(at(h, 6.39, -1)) && !porchSeat(at(h, 5.7, 0)))
        assert(!porchSeat({ ...p, y: p.y + 3.18 }))
        variants.set(h.style + ':' + h.side, h)
      }
const target = new Vector4()
for (const h of variants.values()) {
  const p = at(h),
    initial = { ...p }
  assert(takeSeat(p) && p.cafeSeat.spot.swing)
  const dt = 0.005 + (h.style % 13) * 0.00081
  const seat = p.cafeSeat
  const b = new Batch()
  swingBench(b, h)
  for (let i = 0; i < b.p.length; i += 3) {
    if (b.c[(4 * i) / 3 + 3] < 222) continue
    vertices++
    const z = b.p[i + 2] - suspension.v,
      y = b.p[i + 1] - suspension.y
    for (let k = -12; k <= 12; k++) {
      const t = (k * suspension.end) / 12
      const v = suspension.v + z * Math.cos(t) - y * Math.sin(t)
      const altitude = suspension.y + y * Math.cos(t) + z * Math.sin(t)
      lo = Math.min(lo, v)
      hi = Math.max(hi, v)
      ceiling = Math.max(ceiling, altitude)
      assert(v > 4.683 && v < 6.442 && altitude < 2.884 && altitude > 0.312)
    }
  }
  let speed = 0,
    last = p.x
  for (let i = 0; i < 2841; i++) {
    rock(p, dt, i < 1380 || i % 97 === 26)
    sitting(p, dt)
    steps++
    const q = p.porchMotion
    assert(q && Math.abs(q.angle) <= suspension.end)
    const { x, y, z, w } = showSwing(target, p)
    if (seat.t === 1) {
      const v = (x - p.x) * h.side
      assert(Math.abs(v - 0.033 - suspension.span * Math.sin(q.angle)) < 1e-8)
      assert(Math.abs(w - q.angle * h.side) < 1e-9)
      assert(Math.abs(z - p.z) < 1e-8)
      assert(p.y > h.floor + 1.14 && p.y < h.floor + 1.43)
      assert(Math.abs(y - p.y) < 1.643)
      maximum = Math.max(maximum, Math.abs(q.angle))
      speed = Math.max(speed, Math.abs(q.angular))
      sideways = Math.max(sideways, Math.abs(p.x - last) / dt)
    }
    last = p.x
  }
  assert(speed > 0.15)
  standUp(p)
  for (const key of ['x', 'y', 'z', 'pitch', 'yaw']) assert.equal(p[key], initial[key])
  for (let i = 0; i < 3900 && p.porchMotion; i++) rock(p, 0.01, false)
  assert(!p.porchMotion)
}
assert(sideways < 0.66)
console.log({ homes, seats, variants: variants.size, vertices, steps, maximum, sideways, lo, hi, ceiling })
