// The fast pass carries the complete outline and the solid contacts.
// The close pass adds the joinery that casts a short shadow, the worn
// edges of the steps and the metalwork on each door.
import { course } from '../downtown/materials.js'
import { lace, panel } from './doors.js'
import { grade } from './scullery.js'
const { min, max, abs, round } = Math
const ash = 0x958877,
  iron = 0x273236,
  seam = 0x172325,
  gold = 0xb68c4a,
  zinc = 0x6a7779,
  cream = 0xcac3b2,
  red = 0xa16a54
const sides = [-1, 1]
const stones = [0x908477, 0x92877b, 0xb8ae96, 0x978468, 0xb1a08f, 0xb7a583]
const frames = [0x26433e, 0x6f4935, 0x34424b, 0x762e1d, 0x49625b, 0x29414c, 0x7d462e, 0x3c4640]
const blades = [0x736453, 0xbeb199, 0x92785f, 0x6f756d, 0x898d82, 0x758691]
function flight(B, lot, fine) {
  const { b, door: q, home, c } = lot
  const { x, stone: w, landing, top, lift, count, tread, end } = q
  const h0 = min(-0.4, b.min - b.y, grade(b, x, end) - 0.391)
  const step = stones[(b.seed >> 12) % 6]
  const wood = home && b.seed & 8
  const base = wood ? frames[(b.seed >> 14) & 7] : step
  for (let k = 0; k <= count; k++) {
    const high = top - lift * k
    const lip = landing + k * tread
    const d = k ? tread : landing
    if (!fine) {
      course(B, x, (high + h0) * 0.5 - 0.02, lip, w, high - h0 - 0.04, d + 0.026, base, wood ? 51 : 61)
      course(
        B,
        x,
        high - 0.033,
        lip + 0.027,
        w + 0.022,
        0.066,
        d + 0.031,
        wood ? ash : cream,
        wood ? 51 : 60,
      )
      B.block(x, (high + h0) * 0.5, lip - d * 0.5 + 0.008, w, high - h0, d + 0.04)
    } else {
      course(B, x, high - 0.02, lip + 0.034, w - 0.036, 0.023, 0.039, wood ? c.ink : step, wood ? 51 : 14)
      if (k === 0 && wood) {
        const spans = round(landing / 0.141)
        for (let j = 1; j < spans; j++) panelEdge(B, x, high + 0.003, (j * landing) / spans, w, 0.008, iron)
      } else if (!wood) panelEdge(B, x, high + 0.003, lip - 0.054, w - 0.068, 0.02, iron)
    }
  }
  if (fine) {
    const mat = home ? (b.seed & 1 ? 0x735634 : 0x4f4942) : iron
    panelEdge(B, x, top + 0.011, 0.431, 0.847, 0.421, seam)
    panelEdge(B, x, top + 0.016, 0.431, 0.792, 0.36, mat)
    for (let k = 0; k < 6; k++)
      panelEdge(B, x, top + 0.02, 0.289 + k * 0.058, 0.747, 0.021, home ? 0x7d603e : 0x323231)
    for (const s of sides)
      course(
        B,
        x + s * (w * 0.5 - 0.023),
        top - 0.134,
        landing,
        0.089,
        0.174,
        landing + 0.032,
        step,
        wood ? 51 : 61,
      )
  }
  if (count < 3) return
  for (const s of sides) {
    const u = x + s * (w * 0.5 - 0.058)
    const v = landing - 0.059
    const z = end - 0.071
    if (!fine) {
      for (const f of [0, count]) {
        const y = top + 0.443 - f * lift
        B.box(u, y, f ? z : v, 0.055, 0.937, 0.055, iron, 14)
        B.block(u, y, f ? z : v, 0.075, 0.942, 0.075)
      }
      const middle = (v + z) * 0.5
      B.block(u, top + 0.481 - lift * count * 0.5, middle, 0.065, 0.599, end - landing + 0.014)
      B.beam(
        [u, top + 0.914, v],
        [u, top + 0.914 - lift * count, z],
        0.059,
        wood ? base : iron,
        wood ? 51 : 14,
      )
    } else {
      B.beam([u, top + 0.492, v], [u, top + 0.492 - lift * count, z], 0.022, iron, 14)
      for (let k = 0; k <= count; k++) {
        const m = v + ((z - v) * k) / count,
          h = top - k * lift
        B.box(u, h + 0.024, m, 0.109, 0.046, 0.112, zinc, 14)
        if (k && k < count) B.box(u, h + 0.46, m, 0.026, 0.912, 0.026, iron, 14)
      }
    }
  }
}
function panelEdge(B, x, y, z, w, d, tone) {
  B.quad(
    [x - w * 0.5, y, z + d * 0.5],
    [x + w * 0.5, y, z + d * 0.5],
    [x + w * 0.5, y, z - d * 0.5],
    [x - w * 0.5, y, z - d * 0.5],
    tone,
    14,
    w,
    d,
  )
}
function doorSet(B, lot, fine) {
  const { b, c, door: q, opening, home, shop, works } = lot
  const { x, top: y, width: w } = q
  const seed = b.seed
  const double = works || (w > 1.751 && (seed & 16 || shop))
  const wood = home || (shop && seed & 8)
  const leaf = min(w - 0.218, double ? 1.97 : 1.11)
  const lintel = max(opening + 0.117, y + (works ? 3.62 : 2.315))
  const head = works ? min(lintel - 0.114, y + 3.51) : min(lintel - 0.143, y + 2.246)
  const height = head - y
  const side = (w - leaf) * 0.5
  const strike = seed & 4 ? 1 : -1
  const ink = home && seed & 256 ? frames[(seed >> 3) & 7] : c.ink
  const trim = home && seed & 1 ? c.chalk : works ? zinc : ink
  const finish = wood ? 51 : 14
  const rim = home ? c.chalk : blades[(seed >> 5) % 6]
  const low = min(y, -0.055)
  if (!fine) {
    course(B, x, (low + lintel) * 0.5, 0.061, w, lintel - low, 0.123, trim, finish)
    course(B, x, (y + head) * 0.5, 0.093, leaf + 0.046, height + 0.043, 0.048, seam)
    course(B, x, (y + head) * 0.5, 0.109, leaf, height, 0.029, ink, finish)
    const transom = lintel - head
    if (transom > 0.293)
      panel(
        B,
        x,
        head + transom * 0.5,
        0.086,
        w - 0.23,
        transom - 0.179,
        works ? iron : 0x394747,
        works ? 14 : 12,
      )
    if (!works) {
      const h = home ? 1.086 : seed & 128 ? 0.439 : 0.667
      const center = y + (home ? 1.503 : 1.621)
      const n = double ? 2 : 1
      const span = leaf / n
      if (home || !!(seed & 128)) {
        for (let i = 0; i < n; i++)
          panel(B, x + (i - (n - 1) * 0.5) * span, center, 0.118, span - 0.228, h, 0x354148, 12)
      }
      if (side > 0.336 && home)
        for (let s of sides)
          panel(B, x + s * (leaf + side) * 0.5, y + 1.554, 0.092, side - 0.13, 1.137, 0x566362, 12)
    }
    for (let s of sides)
      course(B, x + s * (w * 0.5 - 0.057), (lintel + y) * 0.5, 0.143, 0.112, lintel - y, 0.156, rim, finish)
    course(B, x, lintel - 0.058, 0.169, w + 0.061, 0.134, 0.191, rim, finish)
    return
  }
  const alarm = works || shop
  const metal = alarm ? zinc : gold
  const n = double ? 2 : 1,
    span = leaf / n
  course(B, x, y + 0.04, 0.214, leaf + 0.052, 0.067, 0.165, brassOrSteel(seed))
  if (lintel - head > 0.293) {
    const v = (lintel + head) * 0.5
    const w0 = w - 0.206
    for (let s of sides)
      course(B, x, v + s * (lintel - head - 0.136) * 0.5, 0.117, w0, 0.038, 0.054, ink, finish)
    const bars = works ? round((lintel - head) / 0.117) : 3
    for (let i = 1; i < bars; i++) {
      if (works) course(B, x, head + ((lintel - head) * i) / bars, 0.124, w0, 0.051, 0.067, zinc, 9)
      else course(B, x + w0 * (i / bars - 0.5), v, 0.111, 0.034, lintel - head - 0.111, 0.052, trim, finish)
    }
  }
  if (double) course(B, x, (head + y) * 0.5, 0.138, 0.056, height, 0.043, iron)
  for (let i = 0; i < n; i++) {
    const u = x + (i - (n - 1) * 0.5) * span
    if (!works && (home || seed & 128)) {
      const h = home ? 1.086 : seed & 128 ? 0.439 : 0.667
      const centre = y + (home ? 1.503 : 1.621)
      const wid = span - 0.189
      for (let s of sides) {
        course(B, u + s * (wid - 0.031) * 0.5, centre, 0.154, 0.035, h + 0.079, 0.05, ink, finish)
        course(B, u, centre + s * (h + 0.034) * 0.5, 0.151, wid, 0.037, 0.047, ink, finish)
      }
      if (home) {
        panel(B, u, centre, 0.133, 0.021, h + 0.023, trim, 14)
        for (const s of sides) panel(B, u, centre + s * 0.181, 0.135, wid - 0.016, 0.024, trim, 14)
      }
    } else if (works) {
      for (let j = 0; j < 6; j++)
        course(B, u, y + 0.419 + j * 0.489, 0.146, span - 0.097, 0.058, 0.051, zinc, 9)
      course(B, u - span * 0.5 + 0.052, y + height * 0.5, 0.148, 0.084, height, 0.046, iron, 14)
    } else {
      course(B, u, y + 1.739, 0.146, 0.299, 0.134, 0.046, cream, 14)
      for (let i = 0; i < 2; i++) panel(B, u, y + 1.718 + i * 0.028, 0.15, 0.217, 0.014, red)
    }
    if (wood)
      for (let s of sides) {
        const k = u + s * span * 0.212
        panel(B, k, y + 0.513, 0.119, span * 0.346, 0.563, iron)
        course(B, k, y + 0.523, 0.142, span * 0.346 - 0.047, 0.502, 0.035, ink, 51)
      }
    course(B, u, y + 0.169, 0.132, span - 0.083, 0.122, 0.029, metal, 14)
    for (let s of [0.41, 1.877])
      course(
        B,
        u - (double ? (i ? -1 : 1) : strike) * (span * 0.5 - 0.022),
        y + s,
        0.146,
        0.032,
        0.126,
        0.045,
        metal,
        14,
      )
  }
  const lock = double ? x - strike * 0.082 : x + strike * (leaf * 0.5 - 0.082)
  course(B, lock, y + 0.982, 0.149, 0.071, 0.206, 0.063, metal, 14)
  B.box(lock, y + 1, 0.173, 0.044, 0.043, 0.089, iron, 14)
  B.box(lock - 0.061 * strike, y + 1, 0.219, 0.154, 0.031, 0.031, metal, 14)
  if (alarm) B.box(x + (w - 0.21) * strike * 0.5, y + 1.113, 0.144, 0.083, 0.157, 0.112, seam, 14)
}
function brassOrSteel(seed) {
  return seed & 16 ? 0x87724b : 0x76736d
}

function eave(B, lot, fine) {
  const { b, c, door: q, high, opening, home, works } = lot
  const { top, width, x, landing, stone } = q
  const { seed } = b
  const line = max(opening + 0.117, top + (works ? 3.62 : 2.315))
  const post = home && landing > 1.24
  const lead = home ? !!(seed & 64) : !!(seed & 16)
  const cover = lead ? blades[(seed >> 4) % 6] : home ? c.roof : c.ink
  const rail = home ? (seed & 1 ? c.chalk : c.ink) : zinc
  const maximum = min(lot.spacing - 0.113, b.w - abs(x) * 2 - 0.134)
  const w = min(maximum, width + 0.32)
  const depth = min(
    lot.depth - 0.055,
    post ? landing + 0.163 : home ? 0.796 + (seed % 436) * 0.001 : 1.072 + (seed % 506) * 0.001,
  )
  const y = min(high - 0.264, max(line + 0.137, top + 2.743))
  const lip = max(top + 2.223, y - depth * (lead ? 0.188 : 0.316))
  const thick = lead ? 0.069 : home ? 0.127 : 0.093
  const a = x - w * 0.5,
    d = x + w * 0.5
  const timber = lead ? 9 : home ? 2 : 14
  if (!fine) {
    const l = [a, lip, depth],
      r = [d, lip, depth],
      u = [d, y, 0],
      v = [a, y, 0]
    const underside = ([x, y, z]) => [x, y - thick, z]
    const h = underside(l),
      j = underside(r),
      k = underside(u),
      m = underside(v)
    B.quad(l, r, u, v, cover, timber, w, depth, 1.037)
    B.quad(m, k, j, h, rail, home ? 51 : 14, w, depth, 0.672)
    B.quad(h, j, r, l, rail, 14, w, thick, 0.843)
    B.quad(h, l, v, m, rail, 14, depth, thick)
    B.quad(k, u, r, j, rail, 14, depth, thick)
    if (post) {
      for (let s of sides) {
        const u = x + (stone * 0.5 - 0.084) * s
        const height = lip - top - 0.049
        const z = landing - 0.104
        B.box(u, top + height * 0.5, z, 0.108, height, 0.111, rail, 51)
        B.block(u, top + height * 0.5, z, 0.105, height, 0.108)
      }
    }
    return
  }
  const flutes = round(w / (lead ? 0.407 : 0.559))
  if (lead || seed % 3 === 2)
    for (let i = 0; i <= flutes; i++) {
      const u = a + 0.021 + (i * (w - 0.042)) / flutes
      B.beam([u, y + 0.006, 0], [u, lip + 0.007, depth], 0.024, lead ? zinc : cover, lead ? 9 : 14)
    }
  B.box(x, lip - thick + 0.021, depth + 0.009, w + 0.057, 0.087, 0.049, lead ? iron : rail, 14)
  B.box(x, y + 0.033, 0.024, w + 0.065, 0.095, 0.053, iron, 9)
  for (let s of sides) {
    const u = x + (stone * 0.5 - 0.084) * s
    const near = x + s * (w * 0.5 - 0.118)
    const height = lip - thick - 0.074
    B.beam(
      [post ? u : near, y - thick - 0.021, 0.044],
      [post ? u : near, lip - thick - 0.024, depth - 0.028],
      0.071,
      rail,
      home ? 51 : 14,
    )
    if (post) {
      const z = landing - 0.104
      for (let v of [0.051, 0.174, height - top - 0.039])
        B.box(u, top + v, z, 0.156, 0.061, 0.159, rail, 51)
      B.beam([u, height - 0.418, z], [u, height + 0.121, z - 0.511], 0.058, rail, 51)
    } else if (lead && !home) {
      B.beam([near, lip + 0.036, depth - 0.093], [near, y + 0.251, 0.051], 0.031, iron, 14)
    } else {
      B.box(near, y - 0.344, 0.183, 0.078, 0.575, 0.08, rail, 14)
      B.beam(
        [near, y - 0.598, 0.183],
        [near, y - thick - 0.058 - (y - lip) * 0.75, depth * 0.75],
        0.059,
        rail,
        home ? 51 : 14,
      )
    }
  }
  const lamp = min(top + 2.021, lip - 0.483)
  if (home) lace(B, x + (seed & 256 ? -1 : 1) * (width * 0.5 - 0.084), lamp, 0.134, rail, seed & 32)
  else {
    const y = lip - thick - 0.028
    B.box(x, y, depth * 0.719, 0.776, 0.085, 0.156, zinc, 14)
    B.box(x, y - 0.058, depth * 0.719, 0.61, 0.048, 0.121, 0xf0dca9, 68)
  }
}
export function serviceDoor(B, lot, fine) {
  if (!lot.door) return
  doorSet(B, lot, fine)
  flight(B, lot, fine)
  eave(B, lot, fine)
}
