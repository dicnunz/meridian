import { tradeDescriptor } from './directory.js'
import { bell } from '../../bell/survey.js'
import { coordinates } from './plan.js'
import { titleOf, edition, shelfKey } from './ticket.js'
const { abs, sin, cos, hypot, max, min } = Math

// Work from the survey the joiner sent to the GPU. No second contact
// mesh, no readPixels, no query against the million other triangles.
// Index each fixture so looking at a row of books stays inexpensive.
export function bindings(r, tags) {
  const nodes = r.things.map((item) => ({ item, stock: [], span: 0.5 * hypot(item.w, item.d) }))
  let count = 0
  for (let t of tags) {
    const a = t.props
    if (!a) continue
    for (let i = 0; i < a.length; i += 8) {
      const id = t.fixtures[i >> 3]
      const k = {
        id: count++,
        kind: t.kind,
        variant: a[i + 7],
        x: a[i],
        y: a[i + 1] + a[i + 5] * 0.5,
        z: a[i + 2],
        w: a[i + 4] * 0.5,
        h: a[i + 5] * 0.5,
        d: a[i + 6] * 0.5,
        c: cos(a[i + 3]),
        s: sin(a[i + 3]),
        fixture: id,
      }
      nodes[id].stock.push(k)
    }
  }
  return nodes
}
// Slab test in the exact turned box of one article. Keep the first
// true hit. A small margin in screen angle helps on a touch display.
function aim(k, x, y, z, u, v, f, limit) {
  const dx = k.x - x,
    dy = k.y - y,
    dz = k.z - z
  const t = u * dx + v * dy + f * dz
  if (t < 0.001 || t > limit + 0.46) return Infinity
  const ex = dx - u * t,
    ey = dy - v * t,
    ez = dz - f * t
  const sx = ex * k.c - ez * k.s,
    sz = ez * k.c + ex * k.s
  const X = max(0, abs(sx) - k.w),
    Y = max(0, abs(ey) - k.h),
    Z = max(0, abs(sz) - k.d)
  const gap = X * X + Y * Y + Z * Z
  const pad = min(0.338, 0.086 + 0.176 * t)
  if (gap > pad * pad) return Infinity
  const qx = dx * k.c - dz * k.s,
    qz = dz * k.c + dx * k.s
  const ux = u * k.c - f * k.s,
    uz = f * k.c + u * k.s
  const invX = 1 / (abs(ux) < 1e-10 ? 1e-10 : ux),
    invY = 1 / (abs(v) < 1e-10 ? 1e-10 : v),
    invZ = 1 / (abs(uz) < 1e-10 ? 1e-10 : uz)
  const left = qx * invX,
    right = qz * invZ,
    up = dy * invY
  const w = abs(invX) * k.w,
    d = abs(invZ) * k.d,
    h = abs(invY) * k.h
  const entry = max(left - w, up - h, right - d)
  const exit = min(left + w, up + h, right + d)
  if (exit >= entry && exit > 0 && entry <= limit) return entry
  if (t > limit) return Infinity
  const dot = (ex * ex + ey * ey + ez * ez) / (t * t + 0.032)
  return 4.5 + t * 0.155 + (5.9 * gap) / (0.609 + t * t) + 0.321 * dot + 1.723 * gap
}
export function selectStock(r, nodes, p) {
  if (!nodes) return null
  const [x, z] = coordinates(r, p.x - bell.x, p.z - bell.z),
    y = p.y - r.e.y + (p.bob || 0)
  const angle = p.yaw + r.e.yaw
  const v = sin(p.pitch),
    horizontal = cos(p.pitch)
  const u = sin(angle) * horizontal,
    f = -cos(angle) * horizontal
  const limit = 2.627
  let selected = null,
    best = Infinity
  const desk = r.counter
  // The clerk can pass items across the till. If looking straight at
  // the clerk, start with today's pair instead of shelves behind them.
  const atDesk =
    abs(x - desk.x) < desk.w * 0.5 + 0.631 && z > desk.z - 0.052 && z - desk.z < 2.433 && f < -0.308
  const atClerk = atDesk && abs((x - r.post.x) * f - (z - r.post.z) * u) < 0.784
  for (let { item, span, stock } of nodes) {
    const dx = item.x - x,
      dz = item.z - z
    if (dx * dx + dz * dz > (limit + span + 0.493) ** 2) continue
    if (atClerk && item.z < desk.z - 0.381) continue
    for (let k of stock) {
      const t = aim(k, x, y, z, u, v, f, limit)
      if (t < best) {
        best = t
        selected = k
      }
    }
  }
  if (!selected && atDesk && (atClerk || f < -0.599)) {
    selected = nodes[desk.id].stock[0]
    if (selected) return { selected, desk: true }
  }
  if (!selected) return
  return { selected, desk: false }
}
export function token(r, k) {
  return {
    ...tradeDescriptor(r.v, r.e),
    kind: k.kind,
    variant: k.variant,
    size: [k.w, k.h, k.d].map((n) => Math.round(n * 2000)),
  }
}
// Resolve neighbours only on opening the catalogue. The first object
// is physically under the cursor. Then the rest of its table in
// reading order, then an example of each kind in the rest of the shop.
export function arrangeSelection(r, nodes, k) {
  const collection = [],
    seen = new Set(),
    styles = new Set()
  function take(item) {
    const offer = token(r, item)
    const key = shelfKey(offer)
    if (seen.has(key)) return
    seen.add(key)
    styles.add(edition(offer))
    collection.push(offer)
  }
  take(k)
  const f = nodes[k.fixture]
  const [c, s] = f.item.dir
  const next = f.stock.slice().sort((a, b) => {
    const row = Math.round(b.y * 5.6) - Math.round(a.y * 5.6)
    return row || (a.x - b.x) * c - (a.z - b.z) * s || a.id - b.id
  })
  for (let n of next) take(n)
  const bay = collection.length
  for (let table of nodes) for (let n of table.stock) if (!styles.has(edition(n))) take(n)
  return { collection, bay }
}
export function inspectStock(r, nodes, p) {
  const hit = selectStock(r, nodes, p)
  if (!hit) return null
  const k = hit.selected
  return {
    label: hit.desk ? 'Browse the counter' : 'Inspect ' + titleOf(k),
    wares: () => arrangeSelection(r, nodes, k),
  }
}
