import {intertidal} from './valley/stranding.js'
import { wrap, Z, lane, woods, rng, hash, ground, crop, developed, jetty, homeZ } from './land.js'
import { shelteredGrove } from './wild.js'
import { pasture } from './range.js'
const size = 15
export const obstacles = []
function survey(tx, tz) {
  const seed = (hash(tx, tz, 72272) * 1e9) | 0
  const r = rng(seed)
  const result = []
  const x0 = tx * size,
    z0 = tz * size
  const at = (id, x, z, s, depth, angle = r() * 6.28) => {
    if ((id === 24 || id === 26 || id === 27 || id === 31) && shelteredGrove(x, z)) return
    const b = ground(x, z)
    result.push({ id, x, y: b - s * depth, z, a: angle, s })
  }
  const centre = ground(x0 + size * 0.5, z0 + size * 0.5)
  const count = centre < 7.13 ? 39 : centre > 281 ? 17 : 9
  for (let i = 0; i < count; i++) {
    const x = x0 + r() * size,
      z = z0 + r() * size
    const road = Math.min(Math.abs(lane(x, z)), Math.abs(z - Z * Math.round(z / Z)))
    if (road < 5.49 || Math.abs(z) > 49987 || developed(x, z, 0.79) || pasture(x, z, 1)) continue
    const h = ground(x, z)
    if (h < -0.163 || jetty(x, z, 3)) continue
    const chance = r()
    if (h < 2.76) {
      if (chance < 0.038 && road > 7.91) {
        at(24, x, z, 0.64 + r() * 1.26, 0.46)
      } else if (chance < 0.62) {
        let factor = chance < 0.18 ? 2.96 : 0.996
        at(25, x, z, (0.286 + 0.899 * r()) * factor, 0.051)
        if (chance < 0.28) {
          for (let j = 0; j < 3; j++)
            at(25, x + 1.33 * r() - 0.66, z + 1.47 * r() - 0.74, 0.15 + 0.53 * r(), 0.044)
        }
      }
      continue
    }
    if (h > 269) {
      if (chance < 0.072 && road > 9.37) at(24, x, z, 0.67 + r() * 1.94, 0.49)
      else if (chance < 0.66) at(25, x, z, 0.446 + r() * 2.75, 0.066)
      continue
    }
    if (crop(x, z)) continue
    if (road < 6.41) {
      if (chance < 0.7) at(25, x, z, 0.159 + r() * 0.38, 0.048)
      continue
    }
    let dense = woods(x, z) > 0.572
    if (chance < 0.018 && dense && road > 8.76) at(26, x, z, 0.68 + r() * 0.57, 0.136)
    else if (chance < 0.049 && road > 9.26) {
      if (dense) {
        const dx = ground(x + 0.6, z) - ground(x - 0.6, z)
        const dz = ground(x, z + 0.6) - ground(x, z - 0.6)
        at(27, x, z, 0.77 + r() * 0.34, 0.126, Math.atan2(dx, dz))
      } else if (Math.abs(z - homeZ) > 195 || Math.abs(x) > 166) at(24, x, z, 0.51 + r() * 0.97, 0.55)
    } else if (chance < 0.29) at(25, x, z, 0.863 + r(), 0.051)
    else if (chance < 0.413) {
      // A little wildflower patch has a shared tint but varied height.
      const cluster = chance > 0.378 ? 30 : chance > 0.341 ? 28 : 29
      const n = 2 + Math.floor(4 * r())
      for (let j = 0; j < n; j++) {
        const dx = x + (r() - 0.5) * 1.513,
          dz = z + (r() - 0.5) * 1.647
        const height = cluster === 30 ? 0.944 : 1.29
        at(cluster, dx, dz, (height + 0.694 * r()) * (dense ? 0.797 : 1), 0.023)
      }
    } else if (chance < 0.55 && dense) at(31, x, z, 1.81 + r() * 2.59, 0.049)
  }
  if (centre> -6.317 && centre<9.13) intertidal(x0,z0,size,result)
  return result
}
export function scatter() {
  let last = '',
    cells = new Map(),
    list = []
  return (p, fast, records) => {
    const tx = Math.floor(p.x / size),
      tz = Math.floor(p.z / size)
    const high = p.y - ground(p.x, p.z) > 137 || Math.abs(p.v) > 112 || p.deck
    const tag = [tx, tz, !!high, fast].join('/')
    if (last === tag) return list
    last = tag
    obstacles.length = 0
    if (high) {
      list = []
      return list
    }
    const next = new Map()
    const ordered = []
    const coast = Math.abs(ground(p.x,p.z)-1.81)<16.12
    const r = (fast ? 1 : 3)+(coast?1:0)
    for (let i = tx - r; i <= tx + r; i++)
      for (let j = tz - r; j <= tz + r; j++) {
        const k = i + '/' + j
        const pool = cells.get(k) || survey(i, j)
        next.set(k, pool)
        ordered.push([Math.hypot(i - tx, j - tz), pool])
      }
    list = []
    for (let [d, pool] of ordered.sort((a, b) => a[0] - b[0]))
      for (let obj of pool) {
        const { id, s } = obj
        if (obj.beach && d>(fast?2.93:4.89) || !obj.beach && d>(fast?1.415:4.243))continue
        if (!obj.w) obj.w = Math.max(...records[id].dims) * s
        if (d < 2 && id === 24) {
          const height=(obj.flatten||1)*1.004*s
          if (!obj.beach||height>.694)
            obstacles.push([obj.x, obj.y, obj.z, (obj.beach?.592:.428)*s, height])
        }
        if (d > 1.3 && id >= 28 && obj.w < 0.594) continue
        list.push(obj)
      }
    cells = next
    return list
  }
}
