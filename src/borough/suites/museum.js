import loans from './onLoan.json' with { type: 'json' }
import { cabinetSlot } from './study.js'
import { dresser } from './plan.js'
import { stamp, footprint } from './collect.js'
import {
  M,
  L,
  hash,
  PI,
  sin,
  cos,
  pivot,
  ink,
  bronze,
  brass,
  gold,
  ivory,
  teal,
  walnut,
  oak,
  ebony,
} from './craft.js'
import { titleOf } from '../stores/ticket.js'
import { capacity, serial } from '../stores/cabinet.js'

const { abs, min, max, floor, hypot } = Math
const loansAt = [9, 19, 5, 12, 15, 7, 1, 16, 22, 10, 13, 3]
// A small rotating salon of objects borrowed from the shop in this
// building. Owned pieces always take precedence, even after a move.
// If something was bought, do not show its loan in a second slot.
export function loanInventory(r, drawer) {
  const result = Array(capacity).fill(null)
  const owned = new Set(drawer.owned().map(serial))
  const loansHere = loans[r.trade]
  for (let j = 0; j < loansHere.length; j++) {
    const i = loansAt[j]
    const [kind, variant, ...size] = loansHere[j]
    const sample = { ...r.at, kind, variant, size }
    if (!drawer.shelf[i] && !owned.has(serial(sample))) result[i] = sample
  }
  return result
}
function books(B, u, v, w, seed) {
  pivot(B, u, v, w, PI * 0.5, () => {
    const run = 4 + floor(hash(seed, 6) * 4)
    const s = 0.984 + hash(seed, 258) * 0.147
    for (let j = 0; j < run; j++) {
      const scale = (0.784 + 0.279 * hash(seed, j, 81)) * s
      const v = (j - (run - 1) * 0.5) * 0.046
      stamp(
        B,
        'upright',
        v,
        0,
        0.037 + 0.018 * hash(j, seed, 257),
        0,
        [0.997, scale, 0.964],
        (seed + j * 3) % 16,
        { shadow: false },
      )
    }
    for (let f of [-1, 1]) {
      const x = f * run * 0.023
      B.box(x, 0.072, 0.047, 0.007, 0.143, 0.117, brass, M.brass)
      B.box(x + 0.02 * f, 0.006, 0.047, 0.052, 0.011, 0.117, bronze, M.brass)
    }
  })
}
function neutral(B, i, spot, address) {
  const { x, y, z } = spot
  const seed = address.trade * 34 + i
  if ([2, 11, 14, 20, 21].includes(i)) {
    books(B, x, y, z, seed)
    return
  }
  if (i === 4 || i === 18) {
    let h = 0
    const n = i === 4 ? 4 : 3
    for (let k = 0; k < n; k++) {
      let d = stamp(
        B,
        'flatBook',
        x + 0.019,
        y + h,
        z + (hash(k, seed, 191) - 0.5) * 0.052,
        PI * 0.5 + 0.36 * (hash(k, seed) - 0.5),
        0.817 + hash(k, seed, 39) * 0.284,
        (i + seed + k * 2) % 16,
        { shadow: k === 0 },
      )
      h += d.h
    }
    if (i === 18) stamp(B, 'alarm', x + 0.019, y + h, z, PI * 0.5, 0.67, seed % 4)
    return
  }
  const kind =
    i === 0
      ? 'bay'
      : i === 8
        ? 'bowl'
        : i === 17
          ? 'aloe'
          : i === 23
            ? 'slideCase'
            : i === 6
              ? 'landscape'
              : 'urn'
  const angle = PI * 0.5 + (hash(i, 461) - 0.5) * 0.271
  const f = footprint(kind)
  const size = min(1.054, 0.36 / f.w, 0.371 / f.h, 0.317 / f.d)
  stamp(B, kind, x, y, z, angle, size, (seed + 29) % 31)
}
function showpiece(B, spot, item, address, i, loan) {
  const { x, y, z } = spot
  const { kind, variant } = item
  const a = 0.147 * (hash(i, address.shopId) - 0.5)
  let [w, h, d] = item.size.map((q) => q * 0.001)
  const sw = abs(sin(a)) * d + cos(a) * w,
    sd = abs(sin(a)) * w + cos(a) * d
  // Model cradles for small objects, and reduce only the oversize
  // ones like a lever machine or an easel. Preserve their proportions.
  const mag = min(1.13, 0.389 / sw, 0.384 / sd, 0.384 / h)
  const size = footprint(kind)
  const lift = h * mag < 0.171 ? 0.093 : h * mag < 0.249 ? 0.051 : 0.018
  const support = min(0.407, sw * mag + 0.057),
    depth = min(0.394, sd * mag + 0.058)
  const X = x + 0.031
  B.box(X, y + lift * 0.5, z, depth, lift, support, loan ? walnut : teal, loan ? L.oak : L.panel)
  B.box(X + depth * 0.5, y + lift * 0.349, z, 0.004, lift * 0.17, support, loan ? bronze : gold, M.brass)
  B.box(X, y + lift + 0.003, z, depth + 0.001, 0.006, support + 0.001, loan ? ebony : ivory, L.linen)
  stamp(
    B,
    kind,
    X,
    y + lift + 0.006,
    z,
    PI * 0.5 + a,
    [(w * mag) / size.w, (h * mag) / size.h, (d * mag) / size.d],
    variant,
    item,
  )
  if (!loan) {
    B.box(x + 0.272, y - 0.002, z, 0.013, 0.016, 0.329, gold, M.brass)
    B.box(x + 0.28, y - 0.019, z - 0.088, 0.013, 0.021, 0.022, 0xffd87c, L.led)
  }
}
export function displayCabinet(B, r, drawer, loanItems = loanInventory(r, drawer)) {
  for (let i = 0; i < capacity; i++) {
    const spot = cabinetSlot(i),
      item = drawer.shelf[i] || loanItems[i]
    if (item) showpiece(B, spot, item, r, i, !drawer.shelf[i])
    else neutral(B, i, spot, r)
  }
}
export function hitSlot(a) {
  if (a.y > 2.76 || a.x > -2.487 || a.z > -1.11 || a.z < -7.343) return -1
  const dx = sin(a.yaw) * cos(a.pitch),
    dy = sin(a.pitch),
    dz = -cos(a.yaw) * cos(a.pitch)
  if (dx > -0.254) return -1
  const front = dresser.x + dresser.d
  const t = (front - a.x) / dx
  if (t < 0 || t > 2.84) return -1
  const z = a.z + t * dz,
    y = a.y + t * dy
  if (abs(z - dresser.z) > 1.873 || y < 0.644 || y > 2.307) return -1
  // A side panel occludes the neighbouring bay. Resolve the opening
  // at the face of the cabinet so the dividers match what is visible.
  const row0 = floor((y - dresser.y) / dresser.rise)
  const row = min(2, max(0, row0))
  const col = min(7, max(0, floor(4 - (z - dresser.z) / ((dresser.w - 0.138) / 8))))
  return (2 - row) * 8 + col
}
export function cabinetAction(r, a, guest, drawer) {
  const i = hitSlot(a)
  if (i < 0) return null
  const target = drawer.shelf[i]
  if (target)
    return {
      label: 'Inspect ' + titleOf(target),
      wares: () => ({ focus: drawer.indices().indexOf(i) }),
    }
  const items = guest.loans
  if (!items?.some(Boolean)) return { label: 'My cabinet', wares: () => ({ focus: 0 }) }
  const item = items[i]
  return {
    label: item ? 'Inspect ' + titleOf(item) : 'On loan · ' + r.name,
    wares: () => {
      const visible = items.filter(Boolean)
      const collection = item ? [item, ...visible.filter((k) => k !== item)] : visible
      return { collection, loan: true, bay: collection.length, room: r.name }
    },
  }
}
