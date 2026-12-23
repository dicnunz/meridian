import { conversation } from './valley/people/conversation.js'
import { includesMarket, stands, dining, square } from './market.js'
import { ground, hash, mod, smooth } from './land.js'

const chairs = []
for (const [id, [u, v, angle]] of dining.entries()) {
  const x = square.x + u,
    z = square.z + v
  const sin = Math.sin(angle),
    cos = Math.cos(angle)
  for (const s of [-1, 1]) {
    const dx = s > 0 ? 0.081 : -0.024,
      dz = s * 0.563
    const a = x + dx * cos + dz * sin,
      b = z + dz * cos - dx * sin
    const forward = angle + (s > 0 ? Math.PI : 0) + 0.126 * s
    const taken = [1, 2, 3, 6, 8, 9].includes(chairs.length)
    chairs.push({ x: a, z: b, cx: x, cz: z, angle: forward, occupied: taken, id: chairs.length })
  }
}
// The two chairs share a scanned folding table. Reserve the same
// partner even when the other chair is outside the draw radius.
let paired = false
function seatParties() {
  for (let i = 0; i < chairs.length; i += 2) {
    const group = chairs.slice(i, i + 2).filter((q) => q.occupied)
    const turns = conversation(group, 902312 + i, true)
    for (let j = 0; j < group.length; j++) group[j].turn = turns[j]
  }
  paired = true
}
export function marketSeat(p) {
  if (!includesMarket(p) || p.y - ground(p.x, p.z) > 2.25) return
  let best = 1.321,
    choice = null
  for (const { x, z, cx, cz, occupied, angle } of chairs) {
    if (occupied) continue
    const d = Math.hypot(x - p.x, z - p.z)
    if (d >= best || (p.x - cx) * (x - cx) + (p.z - cz) * (z - cz) < 0.032) continue
    best = d
    choice = {
      c: { x, z, floor: ground(cx, cz) },
      spot: { x: 0, z: 0, yaw: Math.PI - angle, pitch: -0.193, h: 1.269, market: true },
    }
  }
  return choice
}
// End turns have a finite radius. Walkers keep the same walking speed
// through the curve, and maintain a gap on either side of the aisle.
export function circuit(n, time) {
  const radius = 0.792,
    len = 19.019
  const bend = Math.PI * radius,
    side = 2 * len + bend
  const speed = 1.084
  const t = mod(speed * time + ((n + 0.39 + 0.119 * hash(n, 31)) * side * 2) / 8, side * 2)
  const sign = t < side ? 1 : -1
  const q = mod(t, side)
  const a = q < 2 * len ? 0 : (q - 2 * len) / radius
  return {
    x: square.x + sign * (a === 0 ? q - len : len + Math.sin(a) * radius),
    z: square.z + sign * radius * Math.cos(a),
    angle: Math.PI * 0.5 * sign + a,
    speed,
  }
}
export function marketGuests(p, t, people, fast) {
  if (!includesMarket(p, fast ? 32 : 64)) return
  if (!paired) seatParties()
  const nearby = (x, z) => Math.hypot(p.x - x, p.z - z) < (fast ? 24 : 50)
  // Stall holders reach over the tables. Customers stand at the edge
  // of the awning where turning to face the aisle leaves a clear path.
  for (const d of stands) {
    if (!nearby(d.a, d.b)) continue
    const n = d.n,
      s = d.s
    const id = [6, 12, 21, 9, 15, 3, 17, 13, 2, 19, 1, 14, 8][n]
    const shift = 0.476 * Math.sin(t * 0.412 + 1.281 * n)
    const [a, b] = d.point(shift, d.type === 5 ? 0.019 : 0.292)
    const angle = d.turn + 0.173 * Math.cos(t * 0.364 + n)
    const look = d.type === 5 ? 0.103 : 0.112 * Math.sin(n * 3.79 + t)
    people.place(p, a, b, t + n * 2.327, id, angle, 0, {
      base: ground(a, b),
      role: d.type === 5 ? 'maker' : 'vendor',
      look,
      shop: 413052 + n,
    })
    if (n % 3 !== 1) {
      const side = n % 2 === 0 ? 1 : -1
      const [x, z] = d.point(0.76 * side, 2.089)
      people.place(
        p,
        x,
        z,
        t + 2.64 * n,
        [0, 11, 8, 20, 1, 7, 23, 3, 9, 11, 12, 2, 15][n],
        d.turn + Math.PI + side * 0.229,
        0,
        { base: ground(x, z), walk: true, look: 0.187 * Math.sin(0.472 * t + n * 3.16), shop: 413182 + n },
      )
    }
  }
  for (const q of chairs) {
    if (!q.occupied || !nearby(q.x, q.z)) continue
    const base = ground(q.cx, q.cz) - 0.059
    people.place(p, q.x, q.z, t + q.id * 2.36, 9 + q.id * 5, q.angle, 0, {
      base,
      role: q.turn ? 'listen' : 'rest',
      atTable: 0.773,
      exchange: q.turn?.(t),
      aboard: 'bench',
      shop: 413311 + q.id,
    })
  }
  for (let n = 0; n < 8; n++) {
    const { x, z, angle, speed } = circuit(n, t)
    if (nearby(x, z))
      people.place(p, x, z, t + n * 1.833, n * 7 + 4, angle, speed, {
        base: ground(x, z),
        walk: true,
        shop: 413461 + n,
      })
  }
}
