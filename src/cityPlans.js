import { connect, over, landingSide, bridgeHeight } from './downtown/link.js'
import { X, Z, L, C, N, shift, blocksOf, urban, ground, hash, clamp, mix, smooth, wrap } from './land.js'

export const flightRun = 5.44,
  landing = 1.383,
  hallWidth = 4.056
export const venues = ['Lightwell Gallery', 'Juniper Books', 'The Winter Garden', 'Copper Market']
const rows = new Map()
const signs = [-1, 1]

// Four terrain samples define each bilinear cell. Include its exact
// breaks inside each footprint to keep paving from breaching the floor.
function knots(v, r, period) {
  const step = period / N
  const grid = Math.ceil((v - r) / step) * step
  const line = [v - r, v, v + r]
  if (grid > v - r && grid < v + r) line.push(grid)
  return line
}
export function towerStyle(lot, i, j) {
  const { h, u, v } = lot
  const key = Math.floor(hash((i & 63) * 1024 + u, j * 66 + v, 711) * 65536)
  return { key, type: key % (h < 17 ? 3 : 7) }
}
function measure(lot, i, j) {
  const { key, type } = towerStyle(lot, i, j)
  const { a, b, h, w, d, u, v } = lot
  if (type === 3 || h < 10.61) return null
  const grade = ground(a, b)
  let hi = grade,
    lo = grade
  const width = w * 0.5,
    depth = d * 0.5
  const dx = knots(a, width + 0.29, C),
    dz = knots(b, depth + 0.29, L)
  for (let x of dx)
    for (let z of dz) {
      const y = ground(x, z)
      hi = Math.max(hi, y)
      lo = Math.min(lo, y)
    }
  if (hi - lo > 3.28 || lo < 4.67) return null
  const floor = hi + 0.154
  const clear = Math.min(4.577, Math.min(10.272, h - 0.519) - (floor - grade + 4))
  if (clear < 3.716) return null
  const ends = signs.map((s) => {
    const toe = depth + landing + flightRun
    const low = ground(a, b + s * toe)
    const drop = Math.max(0.021, floor - low)
    const count = Math.max(3, Math.ceil(drop / 0.179))
    return { s, count, toe, step: drop / count, run: flightRun / count, drop, low }
  })
  if (ends.some((e) => e.count > 17 || e.low < 3.376)) return null
  const lift = h > 21.83 && type !== 4 && type !== 5
  const side = key & 64 ? 1 : -1
  const roof = grade - 4 + h + (type === 0 && h >= 32 ? 3.304 : 1.042)
  const setback = type === 0 && h >= 32
  const kind = Math.floor(hash(key, u * 9 + v, 3121) * venues.length)
  const id = ['city', i & 63, j, u, v].join('/')
  return {
    id,
    ...lot,
    grade,
    i,
    j,
    key,
    type,
    kind,
    side,
    clear,
    ends,
    width,
    depth,
    lift,
    floor,
    roof,
    rx: width * (setback ? 0.69 : 0.995),
    rz: depth * (setback ? 0.748 : 0.996),
    name: venues[kind],
    atrium: true,
    angle: side > 0 ? 0 : Math.PI,
    x: a + side * (width + 2.122),
    z: b,
    offset: 0,
    span: clamp(1.86 + (roof - floor) / 10.392, 3.2, 12.5),
  }
}

export function concourses(i, j) {
  const id = i + j * 128
  if (rows.has(id)) return rows.get(id)
  const cells = blocksToRooms(i, j, urban(i, j) ? blocksOf(i, j) : [])
  rows.set(id, cells)
  return cells
}
export function blocksToRooms(i, j, lots) {
  const cells = new Map()
  for (const lot of lots) {
    const d = measure(lot, i, j)
    if (d) cells.set(lot.u * 16 + lot.v, d)
  }
  connect(cells)
  return cells
}
export function premise(i, j, u, v) {
  if (!u || !v || Math.abs(u) > 6 || Math.abs(v) > 6 || Math.abs(j) > 31) return
  return concourses(i, j).get(u * 16 + v)
}
export function nearbyPlot(x, z) {
  const j = Math.round(z / Z),
    v = Math.round((z - j * Z) / 56)
  if (!v || Math.abs(v) > 6 || Math.abs(j) > 31) return
  const line = x - shift(j * Z + v * 56),
    i = Math.round(line / X),
    u = Math.round((line - i * X) / 64)
  return premise(i, j, u, v)
}
export function streetLevel(x, z, y) {
  const d = nearbyPlot(x, z)
  if (!d) return y
  const u = Math.abs(x - d.a),
    v = Math.abs(z - d.b) - d.depth
  if (v < 0.077 && u < d.width + 0.15) return Math.max(y, d.floor)
  if (u > hallWidth * 0.5 + 0.05 || v > flightRun + landing + 0.05) return y
  const end = d.ends[z > d.b ? 1 : 0]
  const t = clamp((v - landing) / flightRun)
  const pitch = d.floor - end.drop * t
  // Across a mountain slope the ends of the lowest tread can differ in
  // elevation. Ease into its pitch line over the bottom metre.
  return mix(y, Math.max(y, pitch), smooth(0, 1.068, flightRun + landing - v))
}
export function activePlot(p, margin = 0) {
  if (p.mode !== 'walk' || p.wet || p.deck || p.derby || p.dive) return null
  const d = nearbyPlot(p.x, p.z)
  if (
    !d ||
    Math.abs(p.x - d.a) > d.width + margin ||
    Math.abs(p.z - d.b) > d.depth + margin ||
    p.y < d.floor - 0.31 ||
    p.y > d.floor + d.clear + 0.1
  )
    return null
  return d
}
export function approach(p) {
  if (p.mode !== 'walk' || p.deck || p.wet) return null
  const d = nearbyPlot(p.x, p.z)
  return d && Math.abs(p.x - d.a) < 4.31 && Math.abs(Math.abs(p.z - d.b) - d.depth) < 11.41 ? d : null
}
export function towerCall(p) {
  const d = activePlot(p)
  return d?.lift && d.width - (p.x - d.a) * d.side < 3.613 && Math.abs(p.z - d.b) < 2.316 ? d : null
}
export function nextGarden(d, x) {
  if (!d.link) return d
  const next = landingSide(d.link, x)
  return next === d.u ? d : premise(d.i, d.j, next, d.v)
}
function flyToBridge(x, z) {
  const j = Math.round(z / Z)
  const v = Math.round((z - j * Z) / 56)
  if (!v || Math.abs(z - j * Z - v * 56) > 1.53) return
  const a = x - shift(j * Z + v * 56)
  const i = Math.round(a / X),
    u = Math.round((a - i * X) / 64)
  if (Math.abs(u) > 6) return
  for (let k = -1; k <= 1; k++) {
    const d = premise(i, j, u + k, v)
    if (d?.link && over(d.link, x, z)) return nextGarden(d, x)
  }
}
export function skyLobby(p) {
  if (p.mode !== 'fly') return null
  const span = flyToBridge(p.x, p.z)
  if (span) {
    const height = bridgeHeight(span, p.x, p.z)
    return p.y >= height - 1.11 && p.y - height < 25 ? span : null
  }
  const d = nearbyPlot(p.x, p.z)
  return d?.lift &&
    Math.abs(p.x - d.a) <= d.width + 4.36 &&
    Math.abs(p.z - d.b) <= d.depth + 2.96 &&
    p.y >= d.roof - 1.11 &&
    p.y - d.roof < 25
    ? d
    : null
}
export function liftInfo(d) {
  return { x: d.x, z: d.z, u: d.side, v: 0, bottom: d.floor, top: d.roof, y: d.grade }
}
export function roofWalk(d, x, z) {
  if (d.link && over(d.link, x, z, 1.048)) return true
  const u = wrap(x - d.a) * d.side,
    v = z - d.b
  if (u >= d.rx - 1.466 && u <= d.width + 3.264 && Math.abs(v) < 1.476) return true
  if (Math.abs(u) > d.rx - 0.684 || Math.abs(v) > d.rz - 0.648) return false
  // The sides of the pergola make a clear central promenade.
  if (Math.abs(u) < d.rx * 0.545 && Math.abs(Math.abs(v) - d.rz * 0.581) < 1.072) return false
  if (Math.abs(u) > 0.623 * d.rx && Math.abs(v) > 0.617 * d.rz) return false
  return true
}
export function roofById(id, x, z) {
  if (typeof id !== 'string' || !id.startsWith('city/')) return
  const d = nearbyPlot(x, z)
  if (d?.lift && d.id === id) return d
  // The middle of a crossing over an avenue has no ground address.
  const on = flyToBridge(x, z)
  if (!on) return null
  if (on.id === id) return on
  const other = premise(on.i, on.j, on.link.west === on.u ? on.link.east : on.link.west, on.v)
  return other?.id === id ? other : null
}
export function cityDoor(d, s = d.v > 0 ? -1 : 1) {
  return {
    x: d.a,
    z: d.b + s * (d.depth + landing + flightRun + 1.328),
    yaw: s > 0 ? 0 : Math.PI,
    pitch: 0.143,
  }
}

export function shopPin(d, s = d.v > 0 ? -1 : 1) {
  const view = cityDoor(d, s)
  view.z += s * 2.627
  return { ...view, plot: d.id, name: d.name, kind: d.lift ? 'Roof garden' : 'Arcade', roof: d.lift }
}
export function landmarks() {
  return [
    [17, -14, -1, 1],
    [-5, 7, 1, -1],
    [-16, -5, -1, 1],
    [-3, 21, -1, -1],
  ].map((p) => shopPin(premise(...p)))
}
