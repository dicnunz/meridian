import { anchored } from './moorings.js'
import { compass, global, harbour, islands, local, pier, quayWall, shore } from './book.js'
import { wallAt } from './lots.js'
const { max, min, abs, sin, cos, PI } = Math
export function launchable(p) {
  if (!local(p.x, p.z) || p.y > 5.48 || p.wet) return false
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  const o = shore(x, z, 0.05)
  return !!o && min(o.w - abs(x - o.x), o.d - abs(z - o.z)) < 8.673
}
// Find a clear stretch of wall. Never put the eye or bow inside a
// bridge pier. Starting parallel to the bank affords steering room.
function find(p, which) {
  if (!local(p.x, p.z, 106)) return
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  let score = which ? 27 * 27 : 115 * 115,
    finish
  for (const o of islands) {
    const a = x - o.x,
      b = z - o.z
    if (max(0, abs(a) - o.w) ** 2 + max(0, abs(b) - o.d) ** 2 > score) continue
    for (let i = 0; i < 4; i++) {
      const [u, v] = compass[i]
      const side = u ? o.w : o.d
      if (abs(a * u + b * v - side) > Math.sqrt(score) + 8) continue
      const across = a * v - b * u,
        end = (u ? o.d : o.w) - o.cut - 1.774
      for (let j = 0; j < 44; j++) {
        const s = max(-end, min(end, across + (j % 2 ? 1 : -1) * j * 0.656))
        if (abs(s) < 9.07) continue
        const d = (across - s) ** 2 + (a * u + b * v - side) ** 2
        if (d >= score) continue
        const deck = global(o.x + u * (side - 3.524) + v * s, o.z + v * (side - 3.524) - u * s)
        if (wallAt(deck.x, 4.92, deck.z, 0.336)) continue
        const sign = sin(p.yaw) * v + cos(p.yaw) * u < 0 ? -1 : 1
        const yaw = Math.atan2(sign * v + 0.349 * u, sign * u - 0.349 * v)
        let bay
        for (const offset of [6.137, 10.95, 14.703, 24.839, 29.411]) {
          const off = side + offset
          const b = global(o.x + u * off + v * s, o.z + v * off - u * s)
          if (channelClear(b.x, b.z, 3.35) && skiffHull(b.x, b.z, yaw)) {
            bay = b
            break
          }
        }
        if (!bay) continue
        score = d
        finish = {
          bay,
          yaw,
          deck: {
            ...deck,
            name: o.name + ' · Lantern Islands',
            yaw: (i - 2) * PI * 0.5 + PI,
            pitch: 0.089,
          },
        }
      }
    }
  }
  return finish
}
export const berth = (p) => (launchable(p) ? find(p, true) : null)
export const tieUp = (p) => find(p, false)?.deck
function channelClear(x, z, r) {
  return !quayWall(x, z, r) && !pier(x, z, r) && !anchored(x, z, r)
}
export function skiffHull(x, z, yaw) {
  if (!local(x, z, 6)) return true
  const c = cos(yaw),
    s = sin(yaw)
  for (const t of [-2.224, -0.92, 0.49, 1.92, 3.196, 4.088]) {
    const r = t > 3.7 ? 0.252 : t > 3 ? 0.712 : 1.224
    if (!channelClear(x + t * s, z - t * c, r)) return false
  }
  return true
}
