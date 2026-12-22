import { roofing } from '../roofing.js'
import { streetAt } from './mews.js'
const { hypot, PI } = Math
const sides = [-1, 1]
const brick = [
  [0x905440, 0xae6849, 0x844436, 0x915041, 0x743425, 0xc69573],
  [0xc2bcb0, 0xc4bba6, 0xaaa69b, 0xe5d9ca, 0xd5c1a6, 0xacc5c3],
  [0x9b5d42, 0xb17553, 0xb58955, 0xc19b6a, 0xc5a384, 0xd4b091],
  [0xc4aa86, 0x945449, 0xd5d9cc, 0xcbb094, 0xa28974, 0x9d9c91],
  [0xcbbbab, 0xb5ac92, 0xab9981, 0x9c9084, 0xb3aa9b, 0x998e7d],
  [0x825546, 0x745044, 0xa36f56, 0x905040, 0x895243, 0x6f433e],
  [0x934f37, 0xa35b44, 0x633931, 0xceb79a, 0x68443b, 0xc68f65],
]
const thresholds = [
  0x0b3733, 0x224655, 0x944933, 0x601d1a, 0x2a3932, 0x9e632e, 0x455148, 0x1f3538, 0x24272d, 0x48453b,
  0xb0a687, 0x8c4324, 0x235355,
]
const frames = [0xe4dbca, 0xc9baa5, 0xefe3d3, 0xc89462, 0x333739, 0xb39973, 0xe0d2ae, 0xbeb19a]
const bases = [0x4a4038, 0x6f6760, 0x726151, 0x5c564c, 0x5b4b43, 0x6d5846]
const roofs = [0x353738, 0x4b4844, 0x3a4347, 0x633d30, 0x7c4936, 0x70554b]
const cladding = [390, 391, 390, 394, 395, 390, 390]
function pick(list, key) {
  return list[key % list.length]
}
export function colours(b) {
  const { seed, group, style } = b
  const pattern = seed % 6 < 2 ? seed : group >>> 0
  return {
    wall: pick(brick[style], pattern),
    plinth: pick(bases, pattern >>> 4),
    cap: pick(roofs, (seed % 5 === 0 ? seed : group) >>> 7),
    sash: cladding[style],
    trim: pick(frames, pattern >>> 8),
    door: pick(thresholds, seed >>> 6),
  }
}
// The two eaves sit flush at a party wall. End gables can be joined
// on a street that drops more than a metre between the first and last.
function roof(B, b, c, close) {
  const { w, d, h, gable, pitched, ridge, seed } = b
  const x = 0.5 * w,
    z = 0.5 * d,
    y = h + (pitched || close ? ridge : 0)
  if (!pitched) {
    const [data, tag] = roofing(w, d, seed, 236)
    B.quad([-x, y, -z], [-x, y, z], [x, y, z], [x, y, -z], data, tag, d, w)
    if (close) {
      for (const k of sides) {
        const x1 = x * k,
          front = k * (z + 0.182)
        B.quad(
          [-x1, h - 0.069, front],
          [x1, h - 0.069, front],
          [x1, y, front],
          [-x1, y, front],
          c.trim,
          14,
          w,
          ridge + 0.069,
          0.72,
        )
        B.quad([-x1, y, k * z], [-x1, y, front], [x1, y, front], [x1, y, k * z], c.cap, 14, 0.182, w)
        B.quad(
          [-x1, h - 0.069, front],
          [-x1, h - 0.069, k * z],
          [x1, h - 0.069, k * z],
          [x1, h - 0.069, front],
          c.plinth,
          14,
          0.182,
          w,
        )
      }
      for (const k of sides)
        if ((k * b.s < 0 ? b.left : b.right) == null || (k * b.s < 0 ? b.left : b.right) < h + b.y)
          B.quad(
            [k * x, h, z * k],
            [k * x, h, -z * k],
            [k * x, y, -z * k],
            [k * x, y, z * k],
            c.plinth,
            14,
            d,
            ridge,
            0.673,
          )
    }
    return
  }
  const rx = gable ? z : x,
    rz = gable ? x : z
  function at(u, y, v) {
    return gable ? [v, y, -u] : [u, y, v]
  }
  const reach = gable ? rx + 0.36 : rx
  const gutter = gable ? rz : rz + 0.336
  for (let sign of sides) {
    const a = reach * sign,
      e = gutter * sign
    const drop = (gutter / rz - 1) * ridge
    B.quad(
      at(-a, h - drop, e),
      at(a, h - drop, e),
      at(a, y, 0),
      at(-a, y, 0),
      c.cap,
      2,
      reach * 2,
      hypot(ridge + drop, gutter),
      sign > 0 ? 0.879 : 0.783,
    )
  }
  for (let k of sides) {
    const a = rx * k,
      e = rz * k
    const lip = gable && close ? 0.313 : 0
    const face = a + k * lip
    if (!gable) {
      const partner = k * b.s < 0 ? b.left : b.right
      if (partner && partner >= h + b.y) continue
    }
    B.quad(
      at(face, h, e),
      at(face, h, -e),
      at(face, y, 0),
      at(face, y, 0),
      c.wall,
      b.style === 3 ? 51 : 60,
      2 * rz,
      ridge,
      0.849,
    )
    if (lip)
      B.quad(at(a, h, e), at(a, h, -e), at(face, h, -e), at(face, h, e), c.trim, 14, rz * 2, lip, 0.714)
  }
}
function sheet(B, w, d, low, high, c, m, k, u = w, v = high - low) {
  const side = k * 0.5 * w,
    face = k * 0.5 * d
  B.quad(
    [-side, low, face],
    [side, low, face],
    [side, high, face],
    [-side, high, face],
    c,
    m,
    u,
    v,
    k === 1 ? 0.911 : 0.813,
  )
}
export function useDoor(house) {
  const { dir, bays } = house
  return dir > 0 ? bays - 1 : 0
}
export function terraceHouse(B, b, level) {
  const { x, z, y, s, w, d, h, seed, foundation, levels, bays } = b
  const lo = foundation - y
  const c = colours(b)
  const top = h + b.ridge * 0.679
  B.overview?.mass(x, foundation, z, w, top - lo, d, c.wall, c.cap, 1, seed)
  B.origin(x, y, z, s > 0 ? 0 : PI)
  B.lease?.(seed)
  const r = 0.5 * w,
    back = 0.5 * d
  if (level === 2) B.block(0, (top + lo) * 0.5, 0, w, top - lo, d)
  const high = level > 0
  for (const k of sides) {
    if (high) {
      sheet(B, w, d, lo, 0, c.plinth, 61, k)
      const jamb = (k === 1 || b.rear) && B.tenant
      if (jamb) jamb.portico = useDoor(b)
      sheet(B, w, d, 0, h, c.wall, c.sash, k, bays, levels)
      if (jamb) delete jamb.portico
    } else sheet(B, w, d, lo, h, c.wall, c.sash, k, bays, levels)
    const partner = k * s < 0 ? b.left : b.right
    if (partner && partner >= y + h) continue
    const end = k * r,
      along = k * back,
      below = partner ? partner - y : lo
    const face = (a, d0, hi, col, m, bays, floors) =>
      B.quad(
        [end, d0, along],
        [end, d0, -along],
        [end, hi, -along],
        [end, hi, along],
        col,
        m,
        bays,
        floors,
        a,
      )
    if (partner) face(0.763, below, h, c.wall, b.style === 3 ? 51 : 60, d, h - below)
    else {
      if (high) face(0.737, lo, 0, c.plinth, 61, d, -lo)
      face(0.818, high ? 0 : lo, h, c.wall, c.sash, 3, levels)
    }
  }
  roof(B, b, c, high)
  if (high) {
    // One painted threshold remains with the shell even when a pane
    // and its individual fanlight are too small to show their hardware.
    const width = 0.566
    if (b.rear)
      B.quad(
        [-b.door + width, 0, -back - 0.037],
        [-b.door - width, 0, -back - 0.037],
        [-b.door - width, 2.24, -back - 0.037],
        [-b.door + width, 2.24, -back - 0.037],
        c.door,
        51,
        1.132,
        2.24,
        0.761,
      )
    B.quad(
      [b.door - width, 0, back + 0.037],
      [b.door + width, 0, back + 0.037],
      [b.door + width, 2.24, back + 0.037],
      [b.door - width, 2.24, back + 0.037],
      c.door,
      51,
      1.132,
      2.24,
      0.767,
    )
  }
}
export function redbricks(B, sites, level) {
  const last = B.tenant
  for (const site of sites)
    if (site.build) {
      for (const { houses } of streetAt(site)) for (const b of houses) terraceHouse(B, b, level)
    }
  B.tenant = last
}
