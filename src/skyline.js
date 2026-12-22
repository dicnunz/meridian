import { roofing } from './roofing.js'
import { landings } from './stairwell.js'
import { ground } from './land.js'
import { premise, towerStyle } from './cityPlans.js'
import { podium } from './podium.js'

const chalk = 0xe4ded0,
  steel = 0x637278,
  brass = 0xb7935f,
  graphite = 0x35444a
const ink = 0x253037,
  zinc = 0x879497,
  terracotta = 0xa06143,
  limestone = 0xc9bca0
const side = [-1, 1]
const finish = [0x9fadaf, 0x636f75, 0xc9cbc4, 0xb9ab98, 0xa0a9a8, 0x809198, 0xaea7a0, 0xb1a08e]
const masonry = [0xbd784d, 0x944e38, 0x82503f, 0xb49572, 0xb98061, 0x633f3a]
const light = 0xffdaa1

// An eight-sided footprint with a continuous cap. Bisected corners catch
// oblique views of the sky and keep the occupied area close to its plan.
function bevel(B, w, d, base, h, cut, shade, type) {
  const x = w * 0.5,
    z = d * 0.5
  const q = [
    [-x + cut, z],
    [x - cut, z],
    [x, z - cut],
    [x, -z + cut],
    [x - cut, -z],
    [-x + cut, -z],
    [-x, -z + cut],
    [-x, z - cut],
  ]
  for (let a = 0; a < 8; a++) {
    const [u, v] = q[a],
      [j, k] = q[(a + 1) % 8]
    B.quad(
      [u, base, v],
      [j, base, k],
      [j, base + h, k],
      [u, base + h, v],
      shade,
      type,
      Math.hypot(u - j, v - k),
      h,
      0.87 + 0.18 * Math.sin(a * 0.78),
    )
    B.quad([u, base + h, v], [j, base + h, k], [0, base + h, 0], [0, base + h, 0], shade, 14, w, d, 1.17)
  }
}
function parapet(B, y, x, z, w, d, col) {
  for (const s of side) {
    B.box(x + s * (w / 2 - 0.19), y, z, 0.29, 0.811, d, col, 14)
    B.box(x, y, z + s * (d / 2 - 0.19), w, 0.811, 0.29, col, 14)
  }
}
function rooftop(B, w, d, h, t, corner, level) {
  const a = w * 0.12 * (t & 1 ? 1 : -1),
    b = d * 0.08 * (t & 2 ? 1 : -1)
  const box = w * 0.42,
    depth = d * 0.57
  const ht = Math.min(h * 0.131, 3.37 + 0.021 * h)
  B.box(a, h + ht * 0.5, b, box, ht, depth, zinc, 14)
  B.box(
    a,
    h + ht + 0.052,
    b,
    box + 0.41,
    0.282,
    depth + 0.41,
    steel,
    14,
    roofing(box + 0.41, depth + 0.41, t, 238),
  )
  if (t % 3 !== 2 && h > 36) {
    const pole = Math.min(24, h * 0.161)
    B.box(a, h + ht + pole * 0.5, b, 0.289, pole, 0.298, graphite, 14)
    B.box(a, h + ht + pole, b, 0.397, 0.475, 0.418, 0xfa4722, 7)
    if (level === 2) {
      for (const s of side) {
        B.beam([a + box * 0.41 * s, h + ht, b + depth * 0.388], [a, h + ht + pole * 0.65, b], 0.054, steel)
        B.box(a + s * 0.37, h + ht + pole * 0.62, b, 0.438, 1.934, 0.33, 0xc2c8c5)
      }
    }
  }
  if (level !== 2) return
  if (!corner) parapet(B, h + 0.283, 0, 0, w, d, graphite)
  for (const s of side) {
    B.box(a, h + ht * 0.47, b + depth * 0.507 * s, box * 0.827, ht * 0.664, 0.22, graphite, 15)
    if (!(t & 4)) {
      B.box(-a * 2.22, h + 0.861, d * 0.17 * s, 1.92, 1.631, 2.58, steel, 14)
      B.box(-a * 2.22, h + 1.714, d * 0.17 * s, 1.99, 0.26, 2.67, graphite, 14, roofing(1.99, 2.67, t, 240))
    }
  }
}

function lobby(B, w, d, key, trim) {
  const hue = key % 3 === 2 ? brass : steel
  for (const k of side) {
    const z = d * 0.5 * k
    const width = w * 0.62
    B.box(0, 5.74, z + 0.117 * k, width, 5.17, 0.32, graphite, 14)
    B.box(0, 5.89, z + 0.247 * k, width - 0.42, 4.66, 0.143, 0x264151, 12)
    B.box(0, 8.267, z + 1.285 * k, width + 0.69, 0.271, 2.83, trim, 14)
    B.box(0, 8.12, z + 2.57 * k, width + 0.55, 0.13, 0.16, hue, 14)
    for (const s of side) {
      B.box(s * width * 0.423, 5.72, z + 2.354 * k, 0.223, 5.52, 0.231, trim, 14)
      B.box(s * width * 0.422, 4.161, z + 2.354 * k, 0.347, 0.87, 0.352, graphite, 14)
      B.box(s * width * 0.312, 6.01, z + 0.379 * k, 0.142, 4.73, 0.147, hue, 14)
      B.box(s * 1.718, 6.08, z + 0.39 * k, 0.21, 4.49, 0.174, hue, 14)
      B.box(s * 0.267, 5.22, z + 0.45 * k, 0.084, 0.87, 0.091, brass, 14)
      B.box(s * width * 0.267, 8.042, z + 1.327 * k, 2.53, 0.036, 0.111, light, 7)
    }
    B.box(0, 6.909, z + 0.365 * k, width, 0.124, 0.17, hue, 14)
    B.box(0, 5.502, z + 0.381 * k, 0.096, 3.14, 0.176, hue, 14)
    B.box(0, 4.062, z + 0.927 * k, width, 0.193, 1.61, 0xaaa59c, 61)
  }
}
function balconies(B, w, d, h, key, col) {
  // Projecting sills, parapets and rail tops. Batch the repeating panels
  // on each floor to preserve shadows without one call per apartment.
  for (const s of side) {
    const z = s * (d * 0.5),
      pot = key % 3 === 2
    const sideSign = (key & 2 ? -1 : 1) * s
    const u = w * 0.137 * sideSign
    for (let y = 10.64, n = 0; y < h - 1.23; y += 3.55, n++) {
      const width = w * (n % 7 === 2 ? 0.566 : 0.674)
      B.box(u, y, z + s * 0.971, width, 0.23, 2.21, col, 14)
      B.quad(
        [u - width * 0.5, y, z + s * 1.943],
        [u + width * 0.5, y, z + s * 1.943],
        [u + width * 0.5, y + 0.938, z + s * 1.943],
        [u - width * 0.5, y + 0.938, z + s * 1.943],
        0x37515c,
        12,
        width,
        0.92,
      )
      if (n > 11) continue
      B.box(u, y + 0.976, z + s * 1.943, width, 0.082, 0.104, graphite, 14)
      if (pot && n & 1) {
        const a = u + Math.sin(key * 0.748 + n) * width * 0.324
        B.box(a, y + 0.61, z + s * 2.063, 2.08, 0.476, 0.513, terracotta, 18)
        B.box(a, y + 0.974, z + s * 2.102, 2.17, 0.473, 0.694, 0x4c6637, 14)
      }
    }
    for (const e of side)
      B.box(u + e * w * 0.212, h * 0.5 + 5.091, z + s * 0.871, 0.138, h - 10.511, 1.974, steel, 14)
  }
}
function crown(B, w, d, h, key, level, selected) {
  const bell = !selected && h > 68 && key % 2
  const cut = Math.min(w, d) * 0.214
  bevel(B, w, d, 0, h, cut, finish[(key * 5) % 8], 17)
  B.block(0, h * 0.5, 0, w - 2 * cut, h, d)
  B.block(0, h * 0.5, 0, w, h, d - 2 * cut)
  for (const s of side) B.block(s * (w * 0.5 - 0.728 * cut), h * 0.5, 0, cut * 0.54, h, d - 0.93 * cut)
  bevel(B, w + 0.686, d + 0.686, h - 0.421, 0.892, cut + 0.154, graphite, 14)
  if (level) {
    const stride = h > 64 ? 14.2 : 10.65
    for (let y = 10.65; y < h - 2; y += stride)
      bevel(B, w + 0.742, d + 0.742, y - 0.13, 0.32, cut + 0.14, zinc, 14)
    if (bell) {
      bevel(B, w * 0.84, d * 0.84, h + 0.1, 3.31, cut * 0.84, 0x68939c, 12)
      bevel(B, w * 0.87, d * 0.87, h + 3.34, 0.392, cut * 0.87, brass, 14)
    }
    if (level === 2) {
      for (const s of side)
        for (const t of side) {
          for (const [x, z] of [
            [w * 0.5, d * 0.5 - cut],
            [w * 0.5 - cut, d * 0.5],
          ]) {
            B.box(s * x, h * 0.5, t * z, 0.376, h + 0.32, 0.374, chalk, 14)
          }
        }
    }
  }
  return h + (bell && level ? 3.67 : 0)
}

export function highrise(B, frontages, lot, i, j, level, selected) {
  const { a, b, u, v, w, d, h, color } = lot
  const { key, type } = towerStyle(lot, i, j)
  const lobbyPlan = premise(i, j, u, v)
  const atrium = level === 2 ? lobbyPlan : null
  const lining = finish[(key >> 6) % 8],
    brick = masonry[(key >> 3) % 6]
  const y = ground(a, b) - 4
  B.origin(a, y, b)
  B.lease?.(key, type, lobbyPlan ? lobbyPlan.floor + lobbyPlan.clear - y : 0)
  const trim = type === 0 ? limestone : type === 3 ? zinc : type === 1 ? graphite : chalk
  const tier = (x, z, lo, top, width, depth, shade, m, ledge = true) => {
    if (atrium && lo === 0) lo = atrium.floor + atrium.clear - y
    const cy = (lo + top) * 0.5
    const roof = top >= h - 0.01 && h > 22 ? 237 : 236
    B.box(
      x,
      cy,
      z,
      width,
      top - lo,
      depth,
      shade,
      m,
      level && ledge ? null : roofing(width, depth, key, roof),
    )
    B.block(x, cy, z, width, top - lo, depth)
    B.overview?.mass(a + x, y + lo, b + z, width, top - lo, depth, shade, 0x767878, 0, key)
    if (level && ledge)
      B.box(
        x,
        top,
        z,
        width + 0.59,
        0.637,
        depth + 0.59,
        trim,
        14,
        roofing(width + 0.59, depth + 0.59, key, roof),
      )
  }
  let cap = h,
    wx = w,
    dz = d
  if (type === 3 && level) {
    cap = crown(B, w, d, h, key, level, selected)
    B.overview?.mass(a, y, b, w, h, d, color, 0x637278, 0, key)
  } else if (type === 0 && h >= 32) {
    // Limestone setback tower. Keep floor rows aligned through both steps.
    const podium = 14.2,
      court = 3.55 * Math.floor(h * 0.205)
    tier(0, 0, 0, podium, w, d, lining, 39)
    tier(0, 0, podium, court, w * 0.88, d * 0.89, color, 6)
    wx = w * 0.694
    dz = d * 0.751
    tier(0, 0, court, h, wx, dz, limestone, 39)
    if (level) {
      for (const s of side)
        for (const e of side)
          B.box(
            s * wx * 0.426,
            (h + podium) * 0.5,
            e * dz * 0.276,
            1.25,
            h - podium + 3.9,
            d * 0.324,
            0xc6b498,
            14,
          )
      B.box(0, h + 1.19, 0, wx * 0.918, 2.318, dz * 0.91, limestone, 39)
      B.box(
        0,
        h + 2.46,
        0,
        wx * 0.951,
        0.36,
        dz * 0.924,
        brass,
        14,
        roofing(wx * 0.951, dz * 0.924, key, 237),
      )
      cap += 2.51
    }
  } else if (type === 4) {
    // Two offset volumes share a low podium. The planted terrace on the
    // short side never crosses the main street or a neighbouring parcel.
    const s = key & 8 ? 1 : -1
    const v0 = Math.max(10.65, 3.55 * Math.floor(h * 0.168))
    wx = w * 0.66
    dz = d * 0.826
    tier(0, 0, 0, v0, w, d, color, 6)
    tier(-s * w * 0.134, -d * 0.049, v0, h, wx, dz, lining, 17)
    if (level === 2) {
      for (let k = -1; k <= 1; k++) {
        B.box(
          -s * w * 0.134 + k * wx * 0.267,
          (h + v0) * 0.5,
          -d * 0.049 + dz * 0.5,
          0.185,
          h - v0 + 0.417,
          0.494,
          zinc,
        )
        B.box(s * w * 0.398, v0 + 0.36, k * d * 0.26, 1.927, 0.69, d * 0.198, terracotta, 18)
        B.box(s * w * 0.398, v0 + 0.999, k * d * 0.26, 2.246, 0.811, d * 0.203, 0x48633a, 14)
      }
    }
  } else {
    tier(
      0,
      0,
      0,
      h,
      w,
      d,
      type === 6 ? lining : color,
      type === 1 || type === 3 ? 17 : type === 0 || type === 2 ? 39 : 6,
    )
    if (level && type === 5) {
      const s = key & 4 ? 1 : -1
      const start = atrium ? atrium.floor + atrium.clear - y : -0.007 * h
      const top = h * 1.051
      B.box(s * w * 0.466, (start + top) * 0.5, 0, w * 0.125, top - start, d * 0.347, brick, 18)
      B.box(s * w * 0.466, h * 1.052, 0, w * 0.139, 0.42, d * 0.361, graphite, 14)
      for (const u of side)
        B.box(
          s * w * 0.466,
          (start + 1.023 * h) * 0.5,
          u * d * 0.196,
          w * 0.139,
          h * 1.023 - start,
          0.71,
          limestone,
          14,
        )
    }
    if (level === 2 && h > 12) {
      if (type === 1) {
        for (let n = 10.64; n < h; n += 10.65) B.box(0, n, 0, w + 0.837, 0.31, d + 0.839, steel, 14)
        for (const s of side)
          for (const t of side) B.box(s * w * 0.5, h * 0.5, t * d * 0.5, 1.13, h + 0.791, 1.04, chalk, 14)
      } else if (type === 2) {
        for (const s of side) {
          const floor = atrium ? atrium.floor + atrium.clear - y : -0.387
          B.box(w * 0.489 * s, (h + floor + 0.387) * 0.5, 0, 1.37, h + 0.387 - floor, d * 0.379, brick, 18)
          B.box(
            w * 0.454 * s,
            (h + floor + 0.358) * 0.5,
            0,
            0.728,
            h + 0.358 - floor,
            d + 0.97,
            terracotta,
            14,
          )
        }
      } else if (type === 6) {
        const base = atrium ? atrium.floor + atrium.clear - y : 8.01
        for (const s of side)
          for (let k = -2; k <= 2; k++)
            B.box(
              k * w * 0.203,
              (h + 0.23 + base) * 0.5,
              s * d * 0.502,
              0.641,
              h + 0.23 - base,
              0.822,
              chalk,
              14,
            )
        for (let y = 10.65; y < h - 2; y += 7.1) B.box(0, y, 0, w + 1.53, 0.261, d + 1.34, zinc, 14)
      }
    }
  }
  if (!level) return
  if (h > 22) {
    if (type === 4) B.origin(a - (key & 8 ? 1 : -1) * w * 0.134, y, b - d * 0.049)
    if (!atrium?.lift && !selected) rooftop(B, wx, dz, cap, key, type === 3, level)
    B.origin(a, y, b)
  }
  if (atrium) podium(B, atrium, frontages)
  if (!frontages) return
  frontages.origin(a, y, b)
  if (type === 5)
    landings(
      frontages,
      w * 0.5285,
      key & 4 ? 1 : -1,
      d * 0.347,
      atrium ? atrium.floor + atrium.clear - y : 0,
      h * 1.051,
      key,
    )
  if (type === 2 && h > 12)
    for (const s of side) {
      if (atrium?.lift && s === atrium.side) continue
      landings(
        frontages,
        w * 0.489 + 0.685,
        s,
        d * 0.379,
        atrium ? atrium.floor + atrium.clear - y : 0,
        h + 0.387,
        key,
      )
    }
  if (!atrium) lobby(frontages, type === 3 ? w * 0.853 : w, d, key, trim)
  if (type === 2 && h > 16) balconies(frontages, w, d, h, key, trim)
  if (!atrium && (type === 5 || type === 1)) {
    const c = type === 1 ? steel : brick
    for (const s of side) {
      frontages.box(s * w * 0.429, 7.27, 0, 0.818, 7.09, d + 2.17, c, 14)
      frontages.box(s * w * 0.359, 7.02, 0, 0.473, 6.384, d + 0.552, c, 14)
    }
    frontages.box(0, 10.631, 0, w + 1.51, 0.587, d + 1.79, trim, 14)
    frontages.box(0, 10.271, 0, w + 1.047, 0.177, d + 1.23, ink, 14)
  }
}
