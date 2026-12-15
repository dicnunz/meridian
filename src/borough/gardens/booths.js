import { hash } from '../../land.js'
import { pitches, names, isFlower, isBake, isPot } from './fair.js'
const { sin, cos, PI } = Math

// All the little objects that belong to a booth are expressed in
// counter space. +z points at the customer. The same four positions
// determine the price cards, the visible contents and the selection.
function trader(plan, s, x, z, sign, pitch, hall) {
  const a = sign > 0 ? 0 : PI
  const [X, Z] = s.world(x, z)
  const id = plan.booths.length
  const seed = hash(id, s.p.id, 109)
  const rotation = s.a + a,
    co = cos(rotation),
    si = sin(rotation)
  const pose = (u, v) => [X + co * u + si * v, Z - si * u + co * v]
  const hand = ([u, v]) => [(u - X) * co - (v - Z) * si, (u - X) * si + (v - Z) * co]
  const key = hall ? 'kiosk' : 'canopy'
  const label = pitches[pitch][0]
  const row = s.place(key, x, 0, z, a, 0, pitch, +hall, seed, id)
  const trader = {
    pose,
    hand,
    hall,
    id,
    row,
    x: X,
    z: Z,
    h: s.y,
    a: rotation,
    pitch,
    label,
    seed,
    sign,
    crates: [],
    block: s.p.id,
  }
  plan.booths.push(trader)
  const at = (u, v) => [x + u * sign, z + v * sign]
  trader.side = seed < 0.5 ? -1 : 1
  const handAt = trader.side * 0.418
  trader.clerk = pose(handAt, 0.148)
  trader.post = s.post(...at(handAt, 0.148), 0.26, 1.691)
  s.shade(...at(handAt, 0.148), 0.421, 0.481)
  for (let side of [-1, 1]) {
    for (let t of [-1, 1]) s.post(...at(1.897 * t, 1.566 * side), 0.087, 2.601)
    s.shade(...at(1.644 * side, 1.072), 0.57, 0.57)
  }
  s.wall(...at(0, 1.041), 3.549, 1.056, 1.178, a)
  s.wall(...at(0, -1.227), 3.556, 0.627, 2.425, a)
  for (let i = -1; i <= 1; i++) {
    s.shade(...at(i * 1.137, 1.118), 0.981, 0.663)
    s.shade(...at(i * 1.137, -1.239), 0.77, 0.642)
  }
  s.shade(x, z, 2.853, 0.131)
  s.light(x, 2.37, z + sign * 0.771, 1.167)
  for (let i = 0; i < 4; i++) {
    const item = pitches[pitch][3][i]
    const u = (i - 1.5) * 0.838,
      v = 1.091
    const [U, V] = at(u, v)
    const row = s.place('crate', U, 0.886, V, a, 0, pitch, +hall, seed, names.indexOf(item))
    trader.crates.push({ item, u, v, row })
    if (isFlower(item)) {
      const t = item === 'gazania' ? 0.755 : item === 'heliophila' ? 0.619 : 0.432
      s.place(
        'asters',
        U,
        0.935,
        V,
        a + i * 0.893,
        0,
        t,
        seed,
        seed,
        0,
        0.933,
        0.813 + 0.376 * hash(i, id, 573),
        0.933,
      )
    }
  }
  for (let side of [-1, 1]) {
    if (side > 0 && id % 5 === 0) continue
    const [x, z] = at(side * 1.588, 1.491)
    const tint = hash(side, id, 801)
    s.place('hanging', x, 1.882, z, a, 0, tint, 0.27 + seed * 0.61, seed, id, 0.837, 0.947, 0.837)
  }
  for (let j = 0; j < 3; j++) {
    const y = [0.913, 1.416, 1.895][j]
    for (let i = -4; i <= 4; i++) {
      if (!j && pitch % 2 && (i === -2 || i === -1)) continue
      const item = trader.crates[(i + 4) % 4].item
      if (isPot(item) || isFlower(item)) continue
      if ((i + 4 + j + pitch) % 3 > 0 && (!j || isBake(item))) continue
      if ((i + 4 + j + pitch) % 3 > 1) continue
      const [x, z] = at(i * 0.376, -1.193)
      const r = hash(i, id + j * 316, 43)
      s.place('cordial', x, y, z, a + (r - 0.5) * 0.32, 0, pitch, +hall, seed, id, 1, 0.913 + 0.221 * r, 1)
      ;(trader.sundry ??= []).push(j * 10 + i)
    }
  }
}
export function booths(plan) {
  plan.booths = []
  for (let s of plan.sites) {
    if (s.type === 'barrows') {
      const g = s.data
      const first = g % 2 ? 1 : -1
      for (let i = 0; i < 3; i++)
        trader(plan, s, (i - 1) * 4.733, 2.821 * first, first, (5 * g + i * 3 + 2) % 12, false)
      for (let j of [-1, 1])
        trader(plan, s, j * 3.253, -2.821 * first, -first, (5 * g + 4 + j + 3) % 12, false)
    }
    if (s.type === 'market') {
      for (let sign of [-1, 1])
        for (let side of [-1, 1]) {
          for (let i = 0; i < 2; i++)
            for (let j = 0; j < 2; j++) {
              const pitch = (i * 5 + j + 3 * (side + 1) + 2 * (sign + 1)) % 12
              trader(
                plan,
                s,
                side * (6.364 + j * 6.324),
                sign * (5.31 + i * 4.829),
                i ? sign : -sign,
                pitch,
                true,
              )
            }
        }
    }
  }
  return plan.booths
}
