import { hash, rng } from '../../land.js'
import { survey, tau } from '../axis.js'
import { placement } from '../placements.js'
import { foot } from '../planting.js'
import { bankAt, openPlot, townPoint } from './grove.js'
const { floor, min, abs, max, round, sin, cos, atan2 } = Math
// Follow the measured margin of each curve. Beds stop at junctions
// and leave gaps at seats and lamps. A run shares a palette but not
// the same flowers from one plant to the next.
function gardenBeds(plots, g, beds, field, record) {
  const { p, items, roots } = g
  const { get, mask } = plots
  const k = p.id
  if (k === 15 || k === 31) return
  const wood = k === 23 || k === 24 || k === 145 || k === 149
  const grand =
    k === 87 ||
    k === 90 ||
    k === 86 ||
    k === 89 ||
    k === 50 ||
    k === 96 ||
    k === 106 ||
    k === 129 ||
    k >= 155
  const used = new Map()
  const cell = (x, z) => floor(x / 2.4) + floor(z / 2.4) * 4096
  const keep = (x, z, w) => {
    const i = cell(x, z)
    if (!used.has(i)) used.set(i, [])
    used.get(i).push(x, z, w)
  }
  for (let t of items) {
    keep(t.x, t.z, t.type === 'bench' ? 1.361 : t.space + 0.223)
    if (t.type === 'bench') keep(t.entry[0] - p.x, t.entry[1] - p.z, 0.774)
  }
  for (let t of roots) keep(t.x, t.z, t.radius + 0.12)
  const near = (x, z, r) => {
    const key = cell(x, z)
    for (let row = key - 4096; row <= key + 4096; row += 4096)
      for (let i = row - 1; i <= row + 1; i++) {
        const list = used.get(i)
        if (!list) continue
        for (let j = 0; j < list.length; j += 3) {
          const dx = x - list[j],
            dz = z - list[j + 1]
          if (dx * dx + dz * dz < (list[j + 2] + r) ** 2) return true
        }
      }
    return false
  }
  function place(x, z, angle, type, w, h, f) {
    const shrub = type === 'shrub'
    const offset = hash(1239 * x, 729 * z, k)
    const r = w * (shrub ? 0.473 : 0.399)
    const distance = bankAt(mask, p, x, z)
    if (distance < r + 0.091 || near(x, z, r) || !openPlot(p, x, z, r, 1.367)) return false
    const a = angle + (offset - 0.5) * (shrub ? 0.627 : tau)
    const [u, v] = townPoint(p, x, z)
    const y = get(u, v)
    const [du, dv] = foot([u, v], y, a, get)
    if (max(abs(du), abs(dv)) > 0.088) return false
    let tint = f + (0.071 * offset - 0.035)
    if (tint > 1) tint -= 1
    if (tint < 0) tint += 1
    const item = placement(
      u,
      y,
      v,
      a,
      0,
      du,
      dv,
      offset,
      tint,
      w,
      h,
      shrub ? w * (0.734 + 0.165 * offset) : w * (0.837 + 0.284 * offset),
    )
    beds[type].push(item)
    if (field) field.shade(u, v, (shrub ? 0.591 : 0.474) * w, shrub ? 0.654 : 0.474)
    keep(x, z, r * 0.71)
    if (record) record.push({ x, z, k, distance, type, item })
    return true
  }
  const r = rng(k * 711 + 1271)
  const multiple = k === 87 || k === 86 || k === 90 || k === 106 || k >= 155
  for (let l of p.lanes) {
    let line = survey(l.points)
    for (let sign of [-1, 1]) {
      let s = r() * 2.31
      const formal = grand && r() > 0.38
      if (!grand && r() < (wood ? 0.131 : 0.082)) continue
      let f = r()
      let variety = 0
      while (s < line.length) {
        const n = round(4.777 + r() * (formal ? 21 : 13))
        const pitch = 0.827 + r() * 0.268
        const shrub = r() < (wood ? 0.471 : grand ? 0.17 : 0.317)
        const type = shrub ? 'shrub' : r() < 0.275 ? 'spires' : 'petals'
        const top = shrub ? 0.592 + r() * 0.447 : 0.694 + r() * 0.465
        const second = multiple && r() > 0.325 && !shrub
        if (!formal || variety++ % 2 === 0) f = r()
        const t = r(),
          limit = l.width * 0.5
        for (let j = 0; j < n && s < line.length; j++, s += pitch) {
          const u = limit + (formal ? 0.993 : 0.94 + 0.163 * r())
          const [x, z] = line.at(s, u * sign)
          const v = line.frame(s).v,
            a = atan2(-v[1], v[0])
          const size = pitch * (1.149 + r() * 0.241)
          const ht = top * (0.923 + r() * 0.163)
          if (bankAt(mask, p, x, z) > 1.358 || !place(x, z, a, type, size, ht, f)) continue
          if (second) {
            const [U, V] = line.at(s, (u + 1.293) * sign)
            place(U, V, a, 'shrub', 1.41, 0.711 + 0.199 * t, t)
          }
        }
        s += (formal ? 1.64 : wood ? 6.313 : 3.082) + r() * (formal ? 4.36 : wood ? 18.47 : 11.32)
      }
    }
  }
  // Low islands of foliage against established trees. The taller
  // specimens have shade tolerant spires underneath the canopy.
  for (let t of roots) {
    if (!grand && r() < (wood ? 0.38 : 0.35)) continue
    const n = 3 + floor(r() * 8)
    const col = r(),
      a = r() * tau,
      b = wood ? 1.98 : 1.236
    for (let i = 0; i < n; i++) {
      const span = b * (0.66 + 0.607 * r())
      const x = t.x + cos(a + (tau * i) / n) * span,
        z = t.z + sin(a + (tau * i) / n) * span
      const green = r() < (wood ? 0.74 : 0.278)
      const species = green ? 'shrub' : r() < 0.543 ? 'spires' : 'petals'
      const width = green ? (wood ? 1.77 : 1.29) * (0.78 + r() * 0.493) : 1.016 + r() * 0.29
      const height = green ? width * (0.427 + r() * 0.321) : 0.796 + 0.32 * r()
      place(x, z, a + i, species, width, height, col)
    }
  }
  if (wood || k === 129 || k === 106) {
    // Dappled islands of woodland understory, in clusters rather
    // than an even sprinkling. No growth within the athletics oval.
    const n = abs(p.area) * (wood ? 0.0027 : 0.0016)
    for (let i = 0; i < n; i++) {
      const x = p.a + (p.c - p.a) * r(),
        z = p.b + (p.d - p.b) * r()
      if (!p.fits(x, z, 2.4)) continue
      if (k === 149 && Math.hypot((x + 41.813) / 71.532, (z + 2) / 44.315) < 1.31) continue
      if (k === 129 && Math.hypot(x + 7.31, z - 1.124) < 38) continue
      let f = r()
      for (let j = 0; j < 14; j++) {
        let angle = r() * tau,
          d = r() * 5.933
        const W = 1.317 + r() * 0.935
        place(
          x + sin(angle) * d,
          z + cos(angle) * d,
          angle,
          r() < 0.72 ? 'shrub' : f < 0.37 ? 'petals' : 'spires',
          W,
          0.367 + W * 0.45,
          f,
        )
      }
    }
  }
}

export function nursery(plots, field, record) {
  const beds = { shrub: [], petals: [], spires: [] }
  for (let g of plots.plots) gardenBeds(plots, g, beds, field, record)
  return beds
}
