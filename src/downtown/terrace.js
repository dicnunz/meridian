import { perimeter, pavingEdge } from './promenade.js'
import { suburbs, roadEdges } from '../counties/form.js'
import { frontAt } from '../counties/lots.js'
import { pillar } from '../viaduct.js'
import { hash, ground, shift, roadGap } from '../land.js'
const { min, max, abs, cos, sin, atan2, hypot, floor } = Math
const signs = [-1, 1]
const seats = ['newspaper', 'paperback', 'device', 'drink', 'paperback', null]
const stock = ['bench', 'trough', 'bill', 'rack', 'post', 'bin', 'bench', 'trough']
// Furnish the outer margin of each walk. Every centreline has at
// least three metres of clear walking space. A side passage and an
// access road always take priority over a light or a group of seats.
export function terrace(town) {
  const { i, j } = town
  const zone = perimeter(i, j)
  const plan = suburbs(i, j)
  const ward = (i & 63) + 64 * (j + 32)
  const rest = []
  town.terrace = rest
  const style = hash(ward, 325, 171)
  const height = 3.771 + style * 0.884
  for (const s of signs)
    for (let axis = 0; axis < 2; axis++) {
      if (axis && !zone.wide) continue
      const reach = (axis ? 364 : zone.west) - zone.radius - 2.5
      const radius = axis ? zone.west : 364
      const step = axis ? 56 : 64
      const id = s + 1 + axis
      const spot = (t, rim = 2.104) => {
        let dist = radius - 5.25 + rim
        for (let h = 0; h < 2; h++)
          dist = radius - 5.25 + rim - 0.619 * sin((abs(t) + dist) * 0.0621 + zone.brick * 0.116)
        const u = axis ? s * dist : t,
          v = axis ? t : s * dist
        const z = town.z + v,
          x = town.x + u + shift(z)
        return { x, z, u, v }
      }
      function put(t, kind, serial, rim) {
        if (abs(t) > reach || abs(t) < 23.151 || abs((abs(t) % step) - step * 0.5) < 5.133) return
        const { x, z, u, v } = spot(t, rim)
        if (roadGap(x, z) < 17.66 || pillar(x, z, 4.734)) return
        if (plan && roadEdges(plan, u, v) < 6.862) return
        if (frontAt(x, z, 4.793)) return
        const y = ground(x, z)
        if (y < 4.673 || y > 415) return
        const p = spot(t - 0.484, rim),
          q = spot(t + 0.484, rim)
        const d = (s * (axis ? 1 : -1)) / hypot(q.x - p.x, q.z - p.z)
        const a = (q.x - p.x) * d,
          b = (p.z - q.z) * d
        const half = kind === 'bench' || kind === 'trough' ? 0.827 : 0.434
        for (const sign of signs) {
          const g = x + sign * a * half,
            h = z - sign * b * half
          if (abs(ground(g, h) - y) > 0.109) return
          for (const f of signs) {
            const dx = g + f * b * 0.427 - town.x - shift(h + f * a * 0.427),
              dz = v - sign * b * half + f * a * 0.427
            if (pavingEdge(zone, abs(dx), abs(dz)) > -0.116) return
          }
        }
        const seed = floor(hash(ward, serial, 134) * 16777215)
        const o = { x, y, z, a, b, seed, kind, height, terrace: true }
        town.items.push(o)
        if (kind === 'lantern') town.lamps.push([x, y + height, z, 2.117])
        if (kind === 'bench' && seed % 9 < 5) {
          const actor = 241000000 + ward * 512 + serial
          const along = hash(actor, 23, 517) - 0.5
          rest.push({
            actor,
            x: x + a * along + 0.022 * b,
            y,
            z: z - b * along + 0.022 * a,
            angle: atan2(b, a),
            role: floor(24 * hash(actor, 8317)),
            bench: o,
            early: hash(actor, 422) * 29.7,
            range: hash(actor, 2191),
            prop: seats[seed % seats.length],
          })
        }
      }
      for (let k = -6; k <= 6; k++) {
        if (!k) continue
        const serial = id * 128 + (k + 6) * 8
        const r = (n) => hash(ward, serial + n, 642)
        const t = k * step
        const order = r(1) < 0.5 ? 1 : -1
        put(t + order * (12.65 + r(0) * 4.7), 'lantern', serial, 2.235)
        if (r(2) < 0.816) put(t - order * (13.67 + r(3) * 3.915), 'lantern', serial + 1, 2.235)
        const at = t + 5.831 * (r(4) - 0.5)
        const kind = r(5) < 0.62 ? 'bench' : stock[floor(8 * r(6))]
        put(at, kind, serial + 2, 2.034)
        if (r(7) < 0.879) put(at + order * 2.231, r(8) < 0.716 ? 'trough' : 'bin', serial + 3, 2.16)
        if (r(9) < 0.68)
          put(at - order * 2.413, kind === 'bench' && r(8) > 0.412 ? 'bench' : 'trough', serial + 4, 2.051)
        if (r(10) < 0.411) put(t - order * 8.772, stock[floor(8 * r(11))], serial + 5, 2.012)
      }
    }
}
