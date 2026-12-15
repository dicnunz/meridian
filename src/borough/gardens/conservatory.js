// Four glass ranges in East Meadow. The plinth is level and the
// two flights of steps take up the difference at each threshold.
import { M, jewel, blade, disc, arc, circle, tau } from '../../bell/iron.js'
import { bevel, turned, pipe } from '../../craft.js'
import { bm, ink, verdigris, black, iron, grey, chrome, brass, gold, flame, oxide, glass } from './works.js'
import { bill } from './bill.js'
const { abs, min, max, hypot, cos, sin, PI, floor, ceil } = Math
const y0 = 0.344,
  xw = 3.978,
  depth = 15.6,
  rise = 0.149,
  tread = 0.282
const width = xw * 2,
  door = 1.261
export const bedStep = 5.04
export const greenhouseFloor = y0
const fern = 0x174238,
  pale = 0xb3cac1,
  trim = 0xf5dfa9,
  teal = 0x397364
const metal = 0x2d574c,
  brick = 0x984f36,
  lip = 0xd5c4a4
const cream = 0xf0dfb5,
  slate = 0x344046,
  pea = 0x5f795d
export const ribs = [
  [3.937, 1.041],
  [3.937, 3.838],
  [3.912, 4.164],
  [3.812, 4.43],
  [3.627, 4.678],
  [3.312, 4.943],
  [2.749, 5.265],
  [0.784, 6.284],
  [0.784, 6.746],
  [0, 7.094],
]
export function coverAt(x, z) {
  const u = abs(x)
  if (u > xw + 0.178 || abs(z) > depth + 0.104) return 0
  if (u >= ribs[0][0]) return 3.871
  for (let i = ribs.length - 1; i > 0; i--) {
    const [l, y] = ribs[i],
      [r, h] = ribs[i - 1]
    if (r <= l) continue
    if (u <= r) return y + ((h - y) * (u - l)) / (r - l)
  }
  return 0
}
export function houseSite(plan, s) {
  const id = s.data
  const stairs = []
  for (let e of bm) {
    const a = e > 0 ? 0 : PI
    // Include the downhill corner in the riser calculation. The shared
    // plinth stays level across the transverse grade of the meadow.
    const lowAt = (v) => min(s.surface(-door, e * v), s.surface(door, e * v))
    let count = max(1, ceil((y0 - lowAt(depth + 0.58)) / rise) - 1)
    let ground = lowAt(depth + tread * count)
    if ((y0 - ground) / (1 + count) > rise) ground = lowAt(depth + tread * ++count)
    const h = (y0 - ground) / (count + 1)
    stairs.push({ e, count, h, ground })
    for (let i = 0; i < count; i++) {
      const z = depth + (i + 0.5) * tread
      s.place('nosing', 0, y0 - (i + 1) * h, e * z, a)
    }
    s.place('transom', 0, 0, e * depth, a)
    s.place('fanGlass', 0, 0, e * depth, a)
    s.place('houseBill' + id, 0, 0, e * depth, a)
    s.place('rainChains', 0, 0, e * depth, a)
    s.wall(e * 3.962, 0, 0.181, 31.23, 4.136)
    for (let side of bm) {
      const w = xw - door
      s.wall(side * (xw - w * 0.5), e * depth, w, 0.257, 4.829)
    }
    s.wall(0, e * depth, 2 * door, 0.341, 4.72, 0, 3.176)
    s.shade(0, e * depth, 1.823, 0.373)
    s.light(0, 3.217, e * (depth + 0.433), 0.753)
  }
  s.ground = (x, z) => {
    if (abs(x) > xw - 0.061) return null
    if (abs(z) < depth) return y0
    if (abs(x) > door + 0.066) return null
    const { count, h } = stairs[z < 0 ? 0 : 1]
    const n = floor((abs(z) - depth) / tread)
    return n < count ? y0 - (1 + n) * h : null
  }
  s.canopy = { w: xw + 0.181, d: depth + 0.137, at: coverAt }
  s.wall(0, 0, 6.292, 31.247, 5.926, 0, 4.227)
  s.wall(0, 0, 1.526, 31.232, 7.132, 0, 5.833)
  for (let name of ['pedestal', 'sills', 'roofCover', 'longRails', 'waterPipes']) s.place(name)
  for (let i = -6; i <= 6; i++) {
    const v = 2.6 * i
    s.place('truss', 0, 0, v)
    if (abs(i) % 2 === 1) {
      s.place('canLight', 0, 0, v)
      s.light(0, 3.485, v, 1.157)
    }
    if (i < 6) for (let j = 1; j < 3; j++) s.place('fillet', 0, 0, v + (j * 2.6) / 3)
    if (abs(i) < 6) for (let e of bm) s.shade(e * 3.513, v, 2.112, 0.651)
  }
  const collections = (plan.ranges ??= [])
  const crops = []
  collections[id] = { id, s, stairs, crops }
  for (let i = 0; i < 6; i++)
    for (let e of bm) {
      const x = e * 2.568,
        z = (i - 2.5) * bedStep
      const species = id * 3 + ((i + Number(e > 0)) % 3)
      const flooded = id === 1
      const terrace = id === 3
      const h = flooded ? 0.559 : terrace ? 0.864 : 0.473
      const Y = y0 + h
      const bed = { id, s, e, i, x, z, h, Y, species, index: crops.length }
      crops.push(bed)
      s.wall(x, z, 2.21, 4.69, Y + 1.133)
      s.shade(x, z, 2.355, 0.726)
      s.place(
        flooded ? 'waterTank' : terrace ? 'pottingTable' : id === 0 ? 'soilBank' : 'sandBed',
        x,
        y0,
        z,
        e < 0 ? 0 : PI,
      )
      if (flooded) s.place('lilySurface', x, Y, z, e < 0 ? 0 : PI)
      const cardZ = z + (i % 2 ? 0.587 : -0.587)
      s.place('botanicCard' + species, e * 1.448, Y, cardZ, (-e * PI) / 2)
      bed.card = { x: e * 1.359, z: cardZ, y: Y + 0.381 }
    }
}
function threshold(b, k) {
  b.box(0, -0.149, 0, 2.64, 0.283, tread, 0xb8a489, M.block)
  b.box(0, -0.022, 0, 2.657, 0.044, tread + 0.007, 0xd5c1aa, M.marble)
  if (k) {
    b.box(0, 0.001, 0.081, 2.55, 0.005, 0.014, brass, M.brass)
    for (let e of bm) b.box(1.251 * e, -0.027, 0.069, 0.127, 0.056, 0.143, 0xc7ac82, M.block)
  }
}
function floorPlate(b, k) {
  b.box(0, -0.051, 0, 7.94, 0.77, depth * 2, grey, M.block)
  b.box(0, y0 - 0.033, 0, 7.938, 0.066, depth * 2, 0xcbb695, M.lime)
  for (let e of bm) {
    b.box(3.919 * e, 0.318, 0, 0.263, 1.442, 31.266, brick, M.brick)
    b.box(3.926 * e, 0.978, 0, 0.297, 0.133, 31.396, lip, M.lime)
    b.box(3.944 * e, 0.174, 0, 0.279, 0.101, 31.362, 0x8b694d, M.block)
    b.box(3.916 * e, 0.762, 0, 0.278, 0.037, 31.389, 0x5d4537, M.block)
    b.box(1.354 * e, y0 - 0.004, 0, 0.154, 0.018, 31.198, slate, M.iron)
    b.box(1.198 * e, y0 - 0.003, 0, 0.121, 0.016, 31.2, 0x9f5430, M.brick)
    b.box(1.007 * e, y0 - 0.004, 0, 0.024, 0.013, 31.186, 0x465554, M.block)
    if (k) {
      for (let i = 0; i < 58; i++)
        b.box(e * 1.353, y0 + 0.005, -15.46 + 0.54 * i, 0.162, 0.007, 0.023, chrome, M.iron)
      for (let j = -1; j <= 1; j++)
        b.box(e * 1.355 + 0.041 * j, y0 + 0.007, 0, 0.012, 0.006, 31.181, grey, M.steel)
    }
  }
  if (k) {
    for (let i = 0; i < 78; i++)
      for (let j = -2; j <= 2; j++) {
        let x = 0.4 * j,
          z = (i - 38.5) * 0.4
        const colour = (i + j) & 1 ? 0xd7c7aa : 0xbfaa8e
        b.quad(
          [x - 0.1984, y0 + 0.003, z + 0.1984],
          [x + 0.1984, y0 + 0.003, z + 0.1984],
          [x + 0.1984, y0 + 0.003, z - 0.1984],
          [x - 0.1984, y0 + 0.003, z - 0.1984],
          colour,
          M.ceramic,
          0.397,
          0.397,
        )
        if (k === 2 && i && j > -2) {
          const X = x - 0.2,
            Z = z - 0.2,
            t = 0.082,
            H = y0 + 0.0043
          b.quad(
            [X - t, H, Z],
            [X, H, Z + t],
            [X + t, H, Z],
            [X, H, Z - t],
            (i + j) % 2 === 0 ? 0x3a5d59 : 0x76513c,
            M.ceramic,
            0.129,
            0.129,
          )
        }
      }
  }
}
function sills(b, k) {
  for (let e of bm) {
    for (let [x, h, y, c] of [
      [3.945, 0.136, 1.123, fern],
      [3.934, 0.068, 2.417, teal],
      [3.935, 0.104, 3.474, fern],
      [3.976, 0.119, 3.857, fern],
      [3.884, 0.063, 4.209, fern],
      [3.34, 0.073, 4.946, fern],
      [2.217, 0.071, 5.541, fern],
      [0.818, 0.112, 6.287, fern],
      [0.784, 0.142, 6.754, teal],
    ]) {
      if (k || h > 0.084) b.box(e * x, y, 0, h + 0.014, h, 31.337, c, M.iron)
    }
    b.box(e * 3.981, 1.172, 0, 0.042, 0.03, 31.347, trim, M.iron)
    b.box(e * 4.038, 3.738, 0, 0.194, 0.148, 31.576, verdigris, M.copper)
    b.box(e * 4.13, 3.801, 0, 0.045, 0.088, 31.53, 0x487a69, M.copper)
    if (k) {
      b.box(e * 3.373, 4.912, 0, 0.114, 0.037, 31.341, cream, M.iron)
      b.box(e * 3.934, 2.411, 0, 0.096, 0.025, 31.35, cream, M.iron)
      b.box(e * 0.826, 6.489, 0, 0.033, 0.031, 31.227, gold, M.brass)
    }
  }
  b.box(0, 7.098, 0, 0.172, 0.164, 31.506, teal, M.copper)
  b.box(0, 7.218, 0, 0.088, 0.095, 31.415, brass, M.brass)
  if (k === 2) {
    for (let i = -29; i <= 29; i++) {
      const z = i * 0.518
      b.tube(0, 7.263, z, 0.034, 0.155, metal, M.iron, 6, 0.012)
      jewel(b, 0, 7.426, z, 0.044, 0.054, brass, M.brass, 7, 4)
    }
  }
}
function rib(b, k, light = false) {
  const section = (x, y, X, Y, w, d, c, z = 0) => blade(b, [x, y, z], [X, Y, z], d, w, c, M.iron)
  const r = light ? 0.029 : 0.071
  for (let e of bm) {
    let path = k ? ribs : ribs.filter((_, i) => [0, 1, 4, 6, 7, 8, 9].includes(i))
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1],
        [X, Y] = path[i]
      section(x * e, y, X * e, Y, r, r * 1.325, light ? teal : fern)
      if (k === 2 && !light)
        section((x - 0.047) * e, y - 0.047, (X - 0.047) * e, Y - 0.047, 0.096, 0.119, teal)
    }
    if (light) continue
    b.box(e * 3.782, 2.369, 0, 0.138, 4.037, 0.169, fern, M.iron)
    if (k)
      for (let y of [0.589, 0.762, 1.201, 2.882, 3.374, 3.689]) {
        b.box(e * 3.781, y, 0, 0.194, 0.061, 0.221, y > 3.3 ? brass : verdigris, M.iron)
        if (k === 2) for (let z of bm) jewel(b, e * 3.69, y, z * 0.068, 0.016, 0.018, brass, M.brass, 7, 4)
      }
    section(e * 3.785, 3.379, e * 2.367, 4.268, 0.099, 0.112, teal)
    section(e * 3.782, 4.277, e * 0.676, 6.143, 0.086, 0.113, fern)
    if (k) {
      section(e * 3.747, 3.143, e * 2.023, 4.277, 0.021, 0.055, metal)
      section(e * 3.657, 3.553, e * 3.657, 4.042, 0.049, 0.102, cream)
      for (let j = 1; j < 4; j++) {
        const x = 3.77 - j * 0.723,
          H = (3.79 - x) * 0.596
        section(e * x, 4.276, e * x, 4.267 + H, 0.025, 0.033, verdigris)
        section(e * x, 4.281, e * (x - 0.71), 4.281 + H + 0.409, 0.025, 0.033, teal)
      }
    }
    if (k === 2) {
      arc(b, e * 3.412, 4.01, 0, 0.222, 0.222, 0.023, 0.041, 0, tau, brass, M.brass, 18)
      arc(b, e * 2.977, 4.158, 0, 0.081, 0.081, 0.021, 0.041, 0, tau, cream, M.iron, 12)
    }
  }
  if (!light) {
    b.box(0, 4.281, 0, 7.637, 0.098, 0.132, teal, M.iron)
    b.box(0, 5.247, 0, 0.101, 1.971, 0.094, fern, M.iron)
    if (k) {
      b.box(0, 4.227, 0, 7.58, 0.019, 0.157, trim, M.iron)
      b.box(0, 6.133, 0, 1.715, 0.093, 0.137, teal, M.iron)
      for (let e of bm) section(0, 4.353, e * 1.291, 5.804, 0.047, 0.079, verdigris)
      circle(b, 0, 5.476, 0, 0.465, 0.039, 0.061, trim, M.iron, k === 2 ? 30 : 15)
    }
  }
}
const fillet = (b, k) => rib(b, k, true)
function pendant(b, k) {
  b.tube(0, 3.927, 0, 0.019, 0.313, black, M.iron, 7)
  const n = k === 2 ? 22 : k ? 12 : 7
  turned(
    b,
    0,
    3.832,
    0,
    [
      [0.374, 0.006],
      [0.38, 0.042],
      [0.29, 0.039],
      [0.124, 0.176],
      [0.087, 0.183],
      [0.068, 0.266],
      [0.021, 0.269],
    ],
    ink,
    M.iron,
    n,
  )
  b.tube(0, 3.825, 0, 0.378, 0.023, brass, M.brass, n)
  jewel(b, 0, 3.795, 0, 0.123, 0.156, flame, M.bulb, n, k === 2 ? 11 : 5)
  if (k) {
    b.tube(0, 3.825, 0, 0.329, 0.021, cream, M.bulb, n)
    b.tube(0, 4.045, 0, 0.112, 0.023, brass, M.brass, n)
  }
}
function glassPanels(b, k) {
  for (let e of bm) {
    for (let i = 1; i < ribs.length; i++) {
      const [x, y] = ribs[i - 1],
        [X, Y] = ribs[i]
      const s = depth + 0.017
      const c = i === 8 ? 0xa5c8b0 : 0xc2e7d9
      b.quad([x * e, y, s], [X * e, Y, s], [X * e, Y, -s], [x * e, y, -s], c, 0, hypot(x - X, y - Y), 2 * s)
    }
  }
}
function fanGlass(b, k) {
  for (let e of bm) {
    const x = 3.946 * e,
      q = door * e
    b.quad(
      [q, 1.03, 0.053],
      [x, 1.03, 0.053],
      [x, 4.172, 0.053],
      [q, 4.172, 0.053],
      0xaeccbc,
      0,
      2.61,
      3.192,
    )
    b.quad(
      [0, 3.167, 0.058],
      [q, 3.167, 0.058],
      [q, 4.171, 0.058],
      [0, 4.171, 0.058],
      0xb6ddce,
      0,
      1.277,
      1.027,
    )
    for (let i = 3; i < ribs.length; i++) {
      const [x, y] = ribs[i - 1],
        [X, Y] = ribs[i]
      if (x === X) continue
      b.quad(
        [e * x, 4.159, 0.057],
        [e * X, 4.159, 0.057],
        [e * X, Y, 0.057],
        [e * x, y, 0.057],
        0xbcddcc,
        0,
        x - X,
        min(y, Y) - 4.159,
      )
    }
    for (let i = 0; i < 6; i++) {
      const x = e * (door + 0.419 * i),
        r = e * (door + 0.419 * (i + 1))
      b.quad(
        [x, 3.411, 0.101],
        [r, 3.411, 0.101],
        [r, 3.816, 0.101],
        [x, 3.816, 0.101],
        i % 3 === 1 ? 0xdd8429 : 0x528e73,
        2,
        0.419,
        0.405,
      )
    }
  }
  disc(b, 0, 5.492, 0.133, 0.627, 0xb45230, 3, k ? 36 : 18)
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6
    const point = (delta, r) => [r * sin(a + delta), 5.492 + r * cos(a + delta), 0.135]
    b.quad(
      point(0, 0.151),
      point(0.177, 0.393),
      point(0, 0.596),
      point(-0.177, 0.393),
      j % 3 === 1 ? 0x428c81 : 0xffc96b,
      3,
      0.132,
      0.496,
    )
  }
}
function transom(b, k) {
  const n = k === 2 ? 36 : k ? 22 : 10
  // Octagonal cast-iron stanchions with footplates.
  for (let e of bm) {
    const w = xw - door,
      u = e * (door + 0.5 * w)
    b.box(u, 0.33, 0, w, 1.412, 0.262, brick, M.brick)
    b.box(u, 1.022, 0.014, w + 0.064, 0.131, 0.306, lip, M.lime)
    b.box(u, 3.367, 0.068, w, 0.147, 0.132, teal, M.iron)
    b.box(u, 2.288, 0.062, w, 0.061, 0.116, fern, M.iron)
    b.box(u, 3.856, 0.062, w, 0.152, 0.184, fern, M.iron)
    if (k) {
      for (let j = 1; j < 6; j++)
        b.box((door + j * 0.419) * e, 2.657, 0.073, 0.051, 3.112, 0.089, metal, M.iron)
      for (let j = 0; j < 3; j++) {
        const x = e * (door + 0.838 * j + 0.419)
        b.box(x, 1.591, 0.076, 0.694, 0.037, 0.042, teal, M.iron)
        if (k === 2) {
          arc(b, x, 2.839, 0.076, 0.331, 0.432, 0.027, 0.048, -PI / 2, PI / 2, teal, M.iron, n / 2)
          for (let d of bm) b.box(x + d * 0.331, 2.564, 0.076, 0.028, 0.581, 0.047, teal, M.iron)
          circle(b, x, 3.053, 0.082, 0.132, 0.018, 0.035, cream, M.paint, 17)
        }
      }
    }
    for (let j = 0; j < 2; j++) {
      const x = (j ? 3.814 : 1.361) * e
      b.tube(x, -0.21, 0.102, 0.116, 4.63, fern, M.iron, k ? 12 : 7)
      b.box(x, 0.416, 0.129, 0.329, 1.158, 0.341, teal, M.iron)
      b.box(x, 0.474, 0.312, 0.236, 0.811, 0.031, fern, M.iron)
      b.box(x, 0.473, 0.332, 0.179, 0.728, 0.019, teal, M.iron)
      for (let y of [1.071, 1.838, 3.302, 3.813, 4.031])
        b.tube(x, y - 0.04, 0.122, 0.167, 0.081, y === 3.813 ? brass : metal, M.iron, k ? 10 : 6)
      if (k) {
        for (let y of [1.124, 1.886, 3.253, 3.769])
          b.tube(x, y - 0.013, 0.102, 0.158, 0.03, trim, M.brass, 10)
        b.box(x, 4.218, 0.131, 0.348, 0.177, 0.33, fern, M.iron)
        jewel(b, x, 4.368, 0.136, 0.114, 0.141, brass, M.brass, k === 2 ? 15 : 9, 6)
      }
      if (k === 2) {
        for (let t = 0; t < 8; t++)
          b.tube(
            x + 0.111 * cos((t * PI) / 4),
            1.173,
            0.102 + 0.111 * sin((t * PI) / 4),
            0.016,
            2.04,
            verdigris,
            M.iron,
            5,
          )
        for (let y of [1.044, 3.91])
          for (let d of bm) jewel(b, x + 0.111 * d, y, 0.302, 0.019, 0.019, bronze, M.brass, 8, 5)
      }
    }
    b.box(e * 1.247, 1.764, 0.041, 0.094, 2.927, 0.128, metal, M.iron)
    if (k) {
      blade(b, [e * 1.111, 3.136, 0.094], [e * 1.236, 2.86, 0.094], 0.137, 0.163, fern, M.iron)
      const x = 1.345 * e
      b.beam([x, 2.482, 0.177], [x, 2.983, 0.642], 0.048, metal, M.iron)
      b.box(x, 2.989, 0.414, 0.043, 0.058, 0.574, metal, M.iron)
      b.tube(x, 2.898, 0.645, 0.012, 0.113, black, M.iron, 7)
      jewel(b, x, 2.758, 0.645, 0.113, 0.177, flame, M.bulb, k === 2 ? 16 : 10, 7)
      b.tube(x, 2.862, 0.645, 0.158, 0.099, ink, M.iron, k === 2 ? 16 : 8, 0.047)
      b.tube(x, 2.573, 0.645, 0.048, 0.04, brass, M.brass, 8, 0.117)
      if (k === 2)
        for (let j = 0; j < 6; j++) {
          const a = (tau * j) / 6
          b.tube(x + 0.102 * cos(a), 2.606, 0.645 + 0.102 * sin(a), 0.009, 0.285, metal, M.iron, 5)
        }
    }
  }
  b.box(0, 3.194, 0.086, 2.834, 0.137, 0.266, metal, M.iron)
  b.box(0, 3.591, 0.082, 2.799, 0.732, 0.218, ink, M.iron)
  b.box(0, 3.154, 0.105, 2.746, 0.039, 0.272, brass, M.brass)
  b.box(0, 4.182, 0.072, 7.923, 0.176, 0.167, teal, M.iron)
  b.box(0, 4.261, 0.084, 7.973, 0.041, 0.171, trim, M.iron)
  for (let e of bm) {
    const x = e * 3.659
    blade(b, [x, 4.276, 0.103], [e * 0.571, 6.218, 0.103], 0.099, 0.091, metal, M.iron)
    if (k) {
      for (let i = 0; i < 7; i++) {
        const x = e * (0.411 + i * 0.465)
        const r = coverAt(x, 0)
        b.box(x, (4.282 + r) * 0.5, 0.067, 0.039, r - 4.282, 0.096, teal, M.iron)
      }
      blade(b, [0.462 * e, 4.867, 0.109], [e * 2.216, 4.279, 0.109], 0.079, 0.054, metal, M.paint)
      arc(b, e * 2.143, 4.348, 0.137, 0.408, 0.408, 0.04, 0.07, -PI / 2, PI / 2, trim, M.brass, n / 2)
      circle(b, e * 2.142, 4.552, 0.137, 0.184, 0.033, 0.067, metal, M.paint, n)
    }
  }
  circle(b, 0, 5.492, 0.162, 0.669, 0.096, 0.125, metal, M.iron, n)
  if (k) {
    circle(b, 0, 5.492, 0.226, 0.728, 0.026, 0.039, brass, M.brass, n)
    circle(b, 0, 5.492, 0.182, 0.194, 0.064, 0.123, teal, M.iron, n)
    for (let i = 0; i < 12; i++) {
      const a = (PI * (i + 0.5)) / 6,
        u = sin(a),
        v = cos(a)
      blade(
        b,
        [u * 0.143, 5.492 + v * 0.143, 0.162],
        [u * 0.613, 5.492 + v * 0.613, 0.162],
        0.041,
        0.018,
        bronze,
        M.brass,
      )
    }
    jewel(b, 0, 5.49, 0.23, 0.156, 0.156, gold, M.brass, k === 2 ? 18 : 11, 8)
  }
  b.tube(0, 6.327, 0.073, 0.056, 1.314, metal, M.iron, 9)
  b.tube(0, 7.436, 0.073, 0.169, 0.188, teal, M.paint, 9, 0.082)
  jewel(b, 0, 7.669, 0.073, 0.134, 0.134, brass, M.brass, n / 2, 7)
  b.tube(0, 7.749, 0.073, 0.059, 0.322, metal, M.iron, 7, 0.002)
}
const bronze = 0x996639
function mainTitle(i) {
  return (b, k) => {
    b.box(0, 3.733, 0.256, 2.348, 1.174, 0.166, ink, M.paint)
    b.box(0, 3.733, 0.347, 2.265, 1.107, 0.032, brass, M.brass)
    if (k) bill(b, 16 + i, 0, 3.733, 0.365, 2.218, 1.087)
  }
}
function cardFor(i) {
  return (b, k) => {
    b.tube(0, -0.191, 0, 0.016, 0.637, ink, M.iron, 8)
    b.tube(0, 0.179, 0, 0.031, 0.074, brass, M.brass, 8)
    bevel(b, 0, 0.381, 0.027, 0.596, 0.301, 0.038, 0.008, iron, M.iron, { coarse: true })
    b.box(0, 0.381, 0.05, 0.581, 0.285, 0.018, brass, M.brass)
    bill(b, 20 + i, 0, 0.381, 0.061, 0.561, 0.276)
    if (k)
      for (let e of bm)
        for (let x of bm) jewel(b, 0.276 * x, 0.381 + 0.131 * e, 0.063, 0.007, 0.007, brass, M.brass, 6, 4)
  }
}
function chains(b, k) {
  for (let e of bm) {
    const x = e * 4.083
    pipe(
      b,
      [
        [x, 3.821, 0],
        [x, 3.681, 0.214],
        [x, 3.331, 0.219],
        [x, 0.767, 0.213],
        [x, 0.495, 0.24],
        [x, 0.35, 0.471],
      ],
      0.061,
      verdigris,
      M.copper,
      k === 2 ? 17 : 10,
    )
    if (k) {
      for (let y of [0.561, 1.626, 2.901, 3.616]) b.tube(x, y, 0.215, 0.07, 0.063, metal, M.iron, 13)
      b.box(x, 0.222, 0.572, 0.298, 0.139, 0.483, 0xc3b9aa, M.block)
      b.box(x, 0.292, 0.572, 0.191, 0.017, 0.429, grey, M.steel)
    }
  }
}
function watering(b, k) {
  for (let e of bm) {
    const x = e * 2.071,
      z = depth - 0.043
    const drop = k === 2 ? 10 : 6
    const bars = [
      [x, 1.683, -z + 0.46],
      [x, 3.806, -z + 0.46],
      [x, 3.874, -z + 0.32],
      [x, 3.907, -z],
      [x, 3.907, z],
      [x, 3.874, z + 0.057],
      [x, 3.484, z + 0.064],
    ]
    pipe(b, bars, 0.043, 0x96704a, M.copper, drop)
    for (let i = -5; i <= 5; i++) {
      const v = i * 2.611
      b.tube(x, 3.742, v, 0.017, 0.167, brass, M.brass, 7)
      b.tube(x, 3.702, v, 0.048, 0.061, verdigris, M.iron, 8, 0.027)
      b.box(x, 4.069, v, 0.028, 0.337, 0.031, metal, M.iron)
      if (k === 2) {
        b.tube(x, 3.697, v, 0.023, 0.019, brass, M.brass, 8)
        b.tube(x, 3.807, v, 0.031, 0.017, brass, M.brass, 8)
      }
    }
    b.tube(x, 1.556, -z + 0.46, 0.067, 0.296, metal, M.iron, 8)
    circle(b, x, 1.711, -z + 0.589, 0.132, 0.024, 0.018, 0x9e321c, M.paint, 18)
    for (let i = 0; i < 3; i++) {
      let a = (i * tau) / 3
      b.beam(
        [x, 1.711, -z + 0.589],
        [x + 0.131 * cos(a), 1.711 + 0.131 * sin(a), -z + 0.589],
        0.017,
        oxide,
        M.paint,
      )
    }
  }
}
function railDetails(b, k) {
  for (let e of bm) {
    const x = e * 3.719
    // Radiator runs, clipped to the brick dwarf walls.
    for (let y of [0.613, 0.843]) {
      b.beam([x, y, -15.293], [x, y, 15.293], 0.065, black, M.iron)
      for (let i = -5; i <= 5; i++) {
        const z = i * 2.602
        b.box(x, y, z, 0.162, 0.154, 0.073, grey, M.iron)
      }
    }
  }
}
export const shelterParts = {
  pedestal: floorPlate,
  sills,
  fillet,
  truss: rib,
  nosing: threshold,
  transom,
  canLight: pendant,
  waterPipes: watering,
  rainChains: chains,
  longRails: railDetails,
  roofCover: glassPanels,
  fanGlass,
}
export function houseDraw(draw, glass) {
  const ranges = {
    pedestal: [
      [2, 17, 9, 0, 0],
      [1, 41, 17, 0, 0],
      [0, 512, 238, 121, 47],
    ],
    sills: [
      [2, 14, 6, 0, 0],
      [1, 72, 33, 54, 17],
      [0, 473, 227, 164, 72],
    ],
    fillet: [
      [1, 31, 13, 0, 0],
      [0, 87, 36, 17, 0],
    ],
    truss: [
      [2, 6, 3.31, 0, 0],
      [1, 22, 8, 0, 0],
      [0, 237, 129, 112, 46],
    ],
    nosing: [
      [1, 13, 4, 0, 0],
      [0, 166, 78, 0, 0],
    ],
    transom: [
      [2, 12, 4, 0, 0],
      [1, 56, 19, 23, 7],
      [0, 451, 215, 121, 41],
    ],
    waterPipes: [
      [2, 14, 6, 0, 0],
      [1, 51, 18, 0, 0],
    ],
    longRails: [[0, 23, 9, 0, 0]],
    rainChains: [
      [2, 12, 5, 0, 0],
      [1, 57, 21, 0, 0],
      [0, 153, 72, 47, 12],
    ],
    canLight: [
      [2, 9, 5, 0, 0],
      [1, 39, 18, 0, 0],
      [0, 152, 77, 0, 0],
    ],
  }
  for (let [key, build] of Object.entries(shelterParts)) {
    if (key === 'roofCover' || key === 'fanGlass')
      draw(key, build, [[1, 481, 225, 0, 0]], glass, { order: 3.956 })
    else draw(key, build, ranges[key])
  }
  for (let i = 0; i < 4; i++)
    draw('houseBill' + i, mainTitle(i), [
      [1, 67, 29, 11, 0],
      [0, 195, 91, 37, 11],
    ])
  for (let i = 0; i < 12; i++)
    draw('botanicCard' + i, cardFor(i), [
      [1, 4.736, 2, 0, 0],
      [0, 22, 11, 0, 0],
    ])
}
