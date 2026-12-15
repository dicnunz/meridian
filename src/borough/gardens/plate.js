// Survey once in metres. Every avenue in the garden plan feeds the
// paving, the itineraries through the square, and the clearance map
// used when planting. The renderer needs two distance fields. A texel
// records signed distances, so a slim stone arris is still visible
// between the gravel and the turf when the visitor kneels nearby.
import { bounds, area, bezier, count } from '../axis.js'
import { plotRing } from '../courts.js'
import { publicSpace, squareName } from '../quarters.js'
import { cityNetwork } from '../network.js'
import { drawPlot } from './drawing.js'
const { min, max, abs, round, ceil, cos, sin, floor, sqrt, PI } = Math
export const pitch = 0.375
export const side = 1800
export const reach = 2.012
const apron = 8
const gain = 127 / reach

export function ellipse(x, z, w, h = w, start = 0, end = PI * 2) {
  const n = max(9, ceil((end - start) * sqrt(max(w, h) * 5.732)))
  return count(n, (t) => [x + w * cos(start + t * (end - start)), z + h * sin(start + t * (end - start))])
}
export function sweeping(a, b, c, d, n = 29) {
  return count(n, (t) => bezier(a, b, c, d, t))
}
export const offset = (ring, x, z) => ring.map((p) => [p[0] + x, p[1] + z])
export function outline(f) {
  const poly = plotRing(f),
    [a, b, c, d] = bounds(poly)
  const x = round((a + c) * 0.5),
    z = round((b + d) * 0.5)
  return {
    x,
    z,
    id: f.index,
    ring: offset(poly, -x, -z),
    name: squareName(f),
    a: a - x,
    b: b - z,
    c: c - x,
    d: d - z,
    area: area(poly),
  }
}

export class Plot {
  constructor(f) {
    Object.assign(this, outline(f))
    this.pitch = pitch
    this.w = ceil((this.c - this.a) / pitch) + 2 * apron
    this.h = ceil((this.d - this.b) / pitch) + 2 * apron
    this.low = this.a - pitch * apron
    this.left = this.b - pitch * apron
    this.lanes = []
    this.marks = []
    this.land = []
    this.plant = []
    this.furniture = []
    this.limit = this.ring.concat([this.ring[0]])
  }
  fits(x, z, r = 0) {
    if (x < this.a + r || x > this.c - r || z < this.b + r || z > this.d - r) return false
    // Exact odd winding and edge clearance in a single pass. A bed
    // has thousands of offsets. No closest-point objects per segment.
    let odd = false
    const line = this.limit
    for (let i = 1; i < line.length; i++) {
      const a = line[i - 1],
        b = line[i]
      const px = x - a[0],
        pz = z - a[1],
        dx = b[0] - a[0],
        dz = b[1] - a[1]
      if (a[1] > z !== b[1] > z && px < (dx * pz) / dz) odd = !odd
      if (r <= 0 || abs(px) > r + abs(dx) || abs(pz) > r + abs(dz)) continue
      const t = max(0, min(1, (px * dx + pz * dz) / max(1e-10, dx * dx + dz * dz)))
      const s = px - dx * t,
        w = pz - dz * t
      if (s * s + w * w <= r * r) return false
    }
    return odd
  }
  // k=1 is the inlaid surface, k=-1 or -2 cuts a void in a surface.
  stripe(w, points, k = 0) {
    this.marks.push({ points, r: w * 0.5, k })
    return points
  }
  lane(w, points, k = 0) {
    if (points.length < 2) throw Error(this.name + ' lane needs two ends')
    this.lanes.push({ width: w, points })
    return this.stripe(w, points, k)
  }
  road(w, ...points) {
    return this.lane(w, points)
  }
  loop(w, x, z, rx, rz = rx, k = 0) {
    return this.lane(w, ellipse(x, z, rx, rz), k)
  }
  square(x, z, w, h, r = 0, k = 0, angle = 0) {
    this.marks.push({ x, z, w: w * 0.5, h: h * 0.5, r, k, angle })
  }
  disc(x, z, r, k = 0) {
    this.square(x, z, r * 2, r * 2, r, k)
  }
  // The footprint is recorded even for open structures. A visitor can
  // walk under a market roof, but it must not sprout trees or flowers.
  landmark(type, x, z, w, h = w, a = 0, data = 0) {
    this.land.push({ type, x, z, w, h, a, data })
  }
  tree(x, z, species = 0, height = 12, spread = 8) {
    this.plant.push({ x, z, species, height, spread })
  }
  align(type, x, z, angle = 0, variant = 0) {
    this.furniture.push({ type, x, z, angle, variant })
  }
}
// Prepack the twenty-two drawings without turning their metre grids.
// Coordinates include the eight-texel apron at every edge. The same
// texel density in a smaller RG8 image saves 1,908,608 bytes before
// mipmaps. tools/civicGardens checks all extents and pair overlaps.
const layout = {
  2: [1282, 213],
  15: [1245, 1584],
  23: [566, 0],
  24: [0, 0],
  31: [857, 1190],
  43: [1553, 213],
  50: [1519, 662],
  59: [0, 1376],
  68: [1553, 433],
  73: [946, 0],
  86: [1471, 0],
  87: [946, 489],
  89: [1196, 690],
  90: [1148, 0],
  96: [258, 1376],
  106: [678, 690],
  121: [678, 1190],
  129: [0, 683],
  145: [1245, 891],
  149: [455, 1376],
  155: [1148, 213],
  156: [1148, 347],
}
// Preserve the drawing on the main thread for the planting and views.
// The worker builds its own copy and transfers just the RG8 image.
let saved
export function gardens(city = cityNetwork()) {
  if (saved && city === saved.city) return saved
  const lots = city.faces.filter((f) => publicSpace(f) && f.index !== 88).map((f) => new Plot(f))
  let y = 0
  const byId = new Map()
  for (const plot of lots) {
    const origin = layout[plot.id]
    if (!origin || origin[0] + plot.w > side || origin[1] + plot.h > side)
      throw Error('No space for garden ' + plot.id)
    plot.u = origin[0]
    plot.v = origin[1]
    y = max(y, plot.v + plot.h)
    byId.set(plot.id, plot)
  }
  for (const plot of lots) drawPlot(plot)
  return (saved = { city, lots, byId, used: y })
}
export const texel = (plot, x, z) => [plot.u + (x - plot.low) / pitch, plot.v + (z - plot.left) / pitch]
// Union a round-ended segment or an oriented rounded rectangle.
// Only visit the strip within two metres of the primitive.
function engrave(data, p, k, x, z, dx, dz, w, h, r, line) {
  const i = p.u,
    j = p.v
  const cx = (x - p.low) / pitch,
    cz = (z - p.left) / pitch
  const inflate = r + reach + 0.06
  const bw = (abs(dx) * w + abs(dz) * h + inflate) / pitch
  const bh = (abs(dz) * w + abs(dx) * h + inflate) / pitch
  const begin = max(0, floor(cx - bw)),
    end = min(p.w, ceil(cx + bw))
  const from = max(0, floor(cz - bh)),
    to = min(p.h, ceil(cz + bh))
  const remove = k < 0
  const channel = remove ? -1 - k : k
  for (let v = from; v < to; v++) {
    let off = ((j + v) * side + i + begin) * 2 + channel
    const b = (v + 0.5 - cz) * pitch
    for (let u = begin; u < end; u++, off += 2) {
      if (remove ? data[off] === 255 : data[off] === 0) continue
      const a = (u + 0.5 - cx) * pitch
      const s = abs(a * dx + b * dz) - w,
        t = abs(b * dx - a * dz) - h
      const g = max(0, s),
        q = max(0, t)
      const sd = sqrt(g * g + q * q) + (line ? 0 : min(0, max(s, t))) - r
      const value = round(sd * gain)
      if (remove) data[off] = min(255, max(data[off], 128 - value))
      else data[off] = max(0, min(data[off], 128 + value))
    }
  }
}
export function pave(plan = gardens()) {
  const data = new Uint8Array(side * side * 2).fill(255)
  for (let p of plan.lots) {
    for (let m of p.marks) {
      if (!m.points) {
        const r = min(m.r, m.w, m.h)
        engrave(data, p, m.k, m.x, m.z, cos(m.angle), sin(m.angle), m.w - r, m.h - r, r, false)
        continue
      }
      const path = m.points
      for (let j = 1; j < path.length; j++) {
        const a = path[j - 1],
          b = path[j]
        const x = (a[0] + b[0]) * 0.5,
          z = (a[1] + b[1]) * 0.5
        const u = b[0] - x,
          v = b[1] - z,
          r = sqrt(u * u + v * v)
        if (r < 0.00001) continue
        engrave(data, p, m.k, x, z, u / r, v / r, r, 0, m.r, true)
      }
    }
  }
  return data
}
export function distance(data, p, x, z, k = 0) {
  const a = p.u + (x - p.low) / pitch - 0.5,
    b = p.v + (z - p.left) / pitch - 0.5
  const i = floor(a),
    j = floor(b),
    u = a - i,
    v = b - j,
    d = 2 * (j * side + i) + k
  if (i < p.u || j < p.v || i + 1 >= p.u + p.w || j + 1 >= p.v + p.h) return -reach
  return (
    ((1 - v) * ((1 - u) * data[d] + u * data[d + 2]) +
      v * ((1 - u) * data[d + 2 * side] + u * data[d + 2 * side + 2]) -
      128) /
    gain
  )
}
