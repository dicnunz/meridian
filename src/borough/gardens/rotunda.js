// The transit room is a dodecagon. Its four open axes meet at
// the pier. The drum and shutters above it turn on a circular race.
import { M, tau, circle, disc, jewel, arc, remap } from '../../bell/iron.js'
import { S } from '../patina.js'
import { turned, pivot, patch } from '../../craft.js'
import { bm, brass, iron, black, flame, grey } from './works.js'
const { PI, cos, sin, min, max, abs, hypot, floor, sqrt } = Math
export const pale = 0xeadcbf,
  ivory = 0xfaf1dc,
  stone = 0xc8af83,
  ash = 0x987e64,
  blackwood = 0x452a21,
  jade = 0x316758,
  shade = 0x23494c,
  marine = 0x13313d,
  cobalt = 0x172a3a,
  leaf = 0xdbab61,
  bronze = 0x885331,
  indigo = 0x142337
export const drumY = 10.104,
  roofRadius = 12.612,
  baseY = 0.537
const radius = 16.927,
  wall = 12.453,
  rim = 13.217,
  step = 0.539
const face = wall * Math.tan(PI / 12)
export function rotundaSite(plan, s) {
  plan.observatory = s
  for (let key of [
    'starMap',
    'transit',
    'hemisphere',
    'planetarium',
    'northPort',
    'outerRings',
    'equatorial',
  ])
    s.place(key)
  s.ground = (x, z) => {
    const d = hypot(x, z)
    return d > radius ? null : min(4, 1 + floor((radius - d) / step)) * baseY * 0.25
  }
  // The dome's opening runs north, plus a short way past the zenith.
  // A ray through the slit meets the telescope, or else the floor.
  s.canopy = {
    w: 13.641,
    d: 13.641,
    at(x, z) {
      const d = hypot(x, z)
      if (d > 13.641) return 0
      if (d > roofRadius) return 9.927
      if (abs(x) < 2.097 && z < 1.762)
        return abs(x) < 0.694 && z < 1.798 && z > -9.312 ? min(23.258, 9.023 - z * 1.366) : 0
      return drumY + sqrt(max(0, roofRadius ** 2 - d * d)) + 0.157
    },
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6,
      x = sin(a),
      z = cos(a),
      door = i % 3 === 0
    s.place(door ? 'transitDoor' : 'transitArc', x * wall, 0, z * wall, a)
    if (door) {
      for (let e of bm) {
        const px = x * wall + e * 3.008 * z,
          pz = z * wall - e * 3.008 * x
        s.wall(px, pz, 1.018, 1.066, 9.448, a)
        s.light(x * (wall + 1.091) + e * 2.781 * z, 3.819, z * (wall + 1.091) - e * 2.781 * x, 0.947)
      }
      s.wall(x * wall, z * wall, 5.536, 1.279, 9.694, a, 5.295)
    } else {
      s.wall(x * wall, z * wall, 6.918, 1.164, 9.698, a)
      s.light(x * (wall - 1.043), 2.822, z * (wall - 1.043), 0.759)
    }
    const angle = a + PI / 12,
      X = sin(angle),
      Z = cos(angle)
    s.place('flute', rim * X, 0, rim * Z, angle)
    s.post(rim * X, rim * Z, 0.817, 1.722)
    s.post(rim * X, rim * Z, 0.601, 9.681, 0.883)
    s.shade(13.097 * X, 13.097 * Z, 1.294, 0.674)
    s.light(X * 13.762, 1.287, Z * 13.762, 0.429)
    s.light(X * 9.918, 6.881, Z * 9.918, 0.751)
  }
  // Volume of the west and east cheeks of the open dome. The street
  // collision model uses tapered sections rather than one large block.
  for (let i = 0; i < 10; i++) {
    const f = i / 10
    const r = sqrt(1 - f * f) * roofRadius
    s.post(0, 0, r + 0.521, drumY + (f + 0.102) * roofRadius, drumY + f * roofRadius)
  }
  s.post(0, 0, 13.286, 10.237, 8.935)
  s.post(0, 0, 3.137, 1.192)
  s.post(0, 0, 2.164, 2.473)
  s.post(0, 0, 1.327, 8.842)
  s.wall(0, 0, 4.318, 2.022, 9.627, 0, 5.482)
  s.shade(0, 0, 3.588, 0.715)
  s.wall(0, 4.531, 1.378, 2.037, 5.211, 0, 0.486)
  for (let i = -8; i <= 3; i++) {
    const lo = max(2.947, 8.059 - (i + 0.672) * 1.356)
    s.wall(0, i, 1.942, 1.19, lo + 3.036, 0, lo - 1.022)
  }
  for (let x of bm) {
    s.light(x * 1.993, 3.261, 3.116, 0.859)
    s.light(x * 1.787, 4.916, -0.973, 0.626)
    s.light(1.736 * x, 7.817, -2.855, 0.615)
  }
}
function arris(b, k) {
  // Stone drums and a deeply fluted shaft.
  const n = [9, 17, 32][k]
  const lathe = (profile, c, m) => turned(b, 0, 0, 0, profile, c, m, n)
  b.box(0, 0.794, 0, 1.283, 0.566, 1.266, ash, S.marble)
  b.box(0, 1.195, 0, 1.136, 0.396, 1.117, stone, S.marble)
  lathe(
    [
      [0.746, 1.37],
      [0.765, 1.514],
      [0.647, 1.582],
      [0.593, 1.776],
      [0.547, 1.82],
    ],
    pale,
    S.marble,
  )
  lathe(
    [
      [0.562, 1.744],
      [0.448, 7.832],
      [0.546, 7.936],
      [0.786, 8.288],
      [0.794, 8.512],
    ],
    ivory,
    S.marble,
  )
  b.box(0, 8.563, 0, 1.717, 0.284, 1.683, pale, S.marble)
  if (!k) return
  lathe(
    [
      [0.607, 1.678],
      [0.618, 1.752],
      [0.564, 1.802],
    ],
    bronze,
    M.brass,
  )
  lathe(
    [
      [0.492, 7.636],
      [0.527, 7.683],
      [0.524, 7.751],
      [0.478, 7.784],
    ],
    leaf,
    M.brass,
  )
  lathe(
    [
      [0.683, 8.261],
      [0.806, 8.288],
      [0.831, 8.344],
      [0.829, 8.407],
    ],
    brass,
    M.brass,
  )
  b.box(0, 1.039, 0.789, 0.97, 0.62, 0.481, marine, M.iron)
  b.box(0, 1.28, 0.947, 0.747, 0.106, 0.219, flame, M.bulb)
  if (k === 2) {
    const m = 14
    patch(
      b,
      m * 5,
      4,
      (t, v, i) => {
        const angle = t * tau
        const h = 1.826 + 5.718 * v
        const f = i % 5
        const d = 0.593 - 0.108 * v - (f === 0 ? 0.0 : f === 2 || f === 3 ? 0.033 : 0.009)
        const a = angle + (f === 0 ? 0 : f <= 2 ? 0.247 : -0.247)
        return [[sin(angle) * d, h, cos(angle) * d], [sin(a), 0.026, cos(a)], t * 3.291, h]
      },
      (i) => (i % 5 === 2 ? 0xd3c19d : pale),
      S.marble,
    )
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      b.beam(
        [0.48 * sin(a), 7.879, 0.48 * cos(a)],
        [0.83 * sin(a), 8.286, 0.83 * cos(a)],
        0.096,
        leaf,
        M.brass,
      )
      jewel(b, 0.82 * sin(a), 8.242, 0.82 * cos(a), 0.091, 0.087, bronze, M.brass, 7, 4)
    }
    for (let e of bm) {
      b.box(e * 0.421, 1.092, 1.041, 0.064, 0.584, 0.079, brass, M.brass)
      for (let j = 0; j < 4; j++) b.box(0, 0.844 + j * 0.086, 1.029, 0.849, 0.032, 0.062, grey, M.iron)
    }
  }
}
function boundaryArch(b, k, r, h, door) {
  const y = 4.091,
    n = k === 2 ? 26 : k ? 14 : 8
  const line = (t, depth) => [r * sin(t), y + h * cos(t), depth]
  const corner = (t, depth) => [r * sin(t), 7.144, depth]
  const q = PI * 0.5
  for (let e of bm) {
    const z = e * 0.429
    patch(
      b,
      n,
      1,
      (u, v) => {
        const a = (u - 0.5) * PI
        const pt = v ? corner(a, z) : line(a, z)
        return [pt, [0, 0, e], pt[0], pt[1]]
      },
      door ? stone : pale,
      S.marble,
    )
  }
  arc(b, 0, y, 0, r, h, 0.21, 1.034, -q, q, stone, S.marble, n)
  for (let e of bm) {
    b.box((face + r) * 0.5 * e, 3.732, 0, face - r + 0.14, 6.832, 0.849, pale, S.marble)
    b.box((face + r) * 0.5 * e, 1.397, 0.0, face - r + 0.266, 1.861, 1.093, ash, S.marble)
    b.box(r * e * 0.986, 2.418, 0, 0.169, 3.477, 1.077, stone, S.marble)
    if (k) {
      b.box(r * e, 4.043, 0.0, 0.467, 0.279, 1.238, ivory, S.marble)
      b.box(r * e, 3.871, 0, 0.351, 0.067, 1.196, bronze, M.brass)
      b.box(e * (r + 0.279), 3.068, 0.458, 0.151, 2.991, 0.209, ivory, S.marble)
      b.box(e * (r + 0.161), 2.463, -0.437, 0.261, 3.063, 0.259, marine, M.iron)
      b.box(e * (r + 0.161), 3.736, -0.457, 0.291, 0.093, 0.267, brass, M.brass)
      arc(b, 0, y, e * 0.526, r + 0.11, h + 0.114, 0.128, 0.136, -q, q, pale, S.marble, n)
      arc(b, 0, y, e * 0.533, r - 0.092, h - 0.102, 0.069, 0.073, -q, q, bronze, M.brass, n)
    }
  }
  b.box(0, 7.947, 0, 2 * face + 0.226, 1.712, 0.921, door ? stone : pale, S.marble)
  if (!k) return
  for (let h of [7.136, 8.651]) {
    b.box(0, h, 0, 2 * face + 0.234, 0.172, 1.119, pale, S.marble)
    b.box(0, h - 0.106, 0, 2 * face + 0.231, 0.051, 1.057, ash, S.marble)
  }
  b.box(0, 6.624, 0.507, 0.441, 0.838, 0.233, stone, S.marble)
  b.box(0, 6.64, 0.639, 0.31, 0.383, 0.091, leaf, M.brass)
  b.box(0, 6.871, -0.578, 0.424, 0.553, 0.229, brass, M.brass)
  if (k === 2) {
    for (let i = -9; i <= 9; i++) {
      const a = (i * PI) / 20
      b.beam(line(a, 0.616), [(r + 0.213) * sin(a), y + (h + 0.207) * cos(a), 0.616], 0.037, ash, M.iron)
    }
    for (let e of bm)
      for (let j = 0; j < 5; j++) {
        b.box((face + r) * 0.5 * e, 2.758 + j * 0.681, 0.427, face - r, 0.019, 0.021, ash, M.wood)
      }
    for (let u = -8; u <= 8; u++) b.box(u * 0.371, 8.777, 0.497, 0.158, 0.18, 0.232, ivory, S.marble)
  }
}
function lamp(b, k) {
  b.box(0, 4.172, 0.684, 0.122, 0.157, 0.9, black, M.iron)
  b.beam([0, 3.77, 0.486], [0, 4.164, 0.952], 0.087, bronze, M.brass)
  b.tube(0, 3.831, 1.111, 0.076, 0.488, brass, M.brass, 8)
  turned(
    b,
    0,
    3.692,
    1.111,
    [
      [0.302, 0.021],
      [0.31, 0.116],
      [0.101, 0.244],
    ],
    marine,
    M.iron,
    k === 2 ? 19 : 8,
  )
  jewel(b, 0, 3.477, 1.111, 0.247, 0.347, flame, M.bulb, k === 2 ? 14 : 8, k === 2 ? 7 : 4)
  b.tube(0, 3.114, 1.111, 0.226, 0.114, bronze, M.brass, k === 2 ? 14 : 8)
  if (k === 2)
    for (let j = 0; j < 6; j++) {
      const a = (tau * j) / 6
      b.tube(0.244 * sin(a), 3.227, 1.111 + 0.244 * cos(a), 0.019, 0.54, marine, M.iron, 5)
    }
}
function passage(b, k) {
  boundaryArch(b, k, 2.553, 2.461, true)
  // Inset coffer of the porch, open on the inside as well.
  b.box(0, 7.927, 0.461, 6.193, 1.261, 0.333, marine, M.iron)
  plaque(b, 0, 0, 7.939, 0.646, 5.843, 1.193)
  for (let e of bm) {
    const x = 2.829 * e
    b.box(0, 7.933 + 0.704 * e, 0.493, 6.358, 0.139, 0.397, leaf, M.brass)
    b.box(x, 2.117, 0.376, 0.371, 3.49, 0.581, shade, M.iron)
    if (!k) continue
    pivot(b, x, 0, 0, 0, () => lamp(b, k))
    b.box(x, 2.499, 0.669, 0.144, 2.141, 0.069, brass, M.brass)
    b.box(x, 1.386, 0.676, 0.246, 0.169, 0.134, leaf, M.brass)
    b.box(x, 0.781, 0.567, 0.653, 0.672, 0.483, marine, M.iron)
    if (k === 2) {
      for (let y of [1.79, 2.114, 2.463, 2.81, 3.141])
        jewel(b, x, y, 0.734, 0.032, 0.032, black, M.iron, 7, 3)
      b.box(x, 2.161, -0.503, 0.161, 2.757, 0.273, brass, M.brass)
    }
  }
}
function arcade(b, k) {
  const w = 2.317,
    h = 2.465,
    y = 4.087
  boundaryArch(b, k, w, h, false)
  b.box(0, 0.943, 0, 5.076, 1.121, 1.046, ash, S.marble)
  b.box(0, 1.559, 0, 5.228, 0.166, 1.202, pale, S.marble)
  b.box(0, 1.433, 0, 5.343, 0.087, 1.184, bronze, M.brass)
  if (!k) return
  for (let e of bm) {
    b.box(0, y + 0.027 * e, 0, 4.629, 0.131, 0.169, marine, M.iron)
    b.box(0, 1.769, 0, 4.628, 0.162, 0.186, marine, M.iron)
    b.box(e * 2.124, 2.749, 0, 0.119, 2.632, 0.193, marine, M.iron)
  }
  for (let j = -4; j <= 4; j++) {
    b.box(j * 0.462, 2.773, 0.0, 0.068, 2.597, 0.108, marine, M.iron)
    if (k === 2) {
      b.box(j * 0.462, 1.716, 0, 0.11, 0.308, 0.131, leaf, M.brass)
      jewel(b, j * 0.462, 3.647, 0, 0.067, 0.076, leaf, M.brass, 7, 4)
    }
  }
  for (let j = 1; j < 4; j++) b.box(0, 1.753 + j * 0.612, 0.019, 4.662, 0.051, 0.086, bronze, M.brass)
  const n = k === 2 ? 25 : 13
  arc(b, 0, y, 0, 1.871, 1.94, 0.114, 0.136, -PI * 0.5, PI * 0.5, shade, M.iron, n)
  arc(b, 0, y, 0.059, 0.679, 0.713, 0.141, 0.114, -PI * 0.5, PI * 0.5, bronze, M.brass, n)
  for (let j = -6; j <= 6; j++) {
    const a = (j * PI) / 12
    b.beam([sin(a) * 0.635, y + 0.677 * cos(a), 0], [sin(a) * w, y + h * cos(a), 0], 0.071, marine, M.iron)
    if (k === 2) {
      jewel(b, 1.874 * sin(a), y + 1.94 * cos(a), 0.0, 0.099, 0.087, leaf, M.brass, 8, 4)
      if (j < 6) {
        const t = a + PI / 12
        b.beam(
          [sin(a) * w, y + h * cos(a), 0],
          [1.877 * sin(t), y + 1.947 * cos(t), 0],
          0.038,
          brass,
          M.brass,
        )
      }
    }
  }
  disc(b, 0, y + 0.02, 0.0, 0.582, flame, M.bulb, 17)
  circle(b, 0, y + 0.02, 0.0, 0.542, 0.119, 0.127, shade, M.iron, 21)
  b.box(0, 7.943, 0, 4.363, 0.858, 1.011, marine, S.louver)
  for (let e of bm)
    for (let i = -2; i < 3; i++) {
      b.box(0, 7.942 + i * 0.143, e * 0.541, 4.312, 0.066, 0.111, shade, M.iron)
      if (k === 2) b.box(i * 0.979, 7.947, e * 0.568, 0.051, 0.917, 0.097, brass, M.brass)
    }
}
export function paintSkyHall({ sheet, type, rect, poly, circle, outline }) {
  const ink = '#142d36',
    shell = '#ffecbe',
    brass = '#e4b467'
  sheet(63, ink, () => {
    for (let i = 0; i < 2; i++) {
      let y = 128 * i
      outline(6, y + 6, 500, 116, 7, brass, 3)
      outline(12, y + 12, 488, 104, 4, '#986e38', 1.8)
      type(
        i ? 'OPTICAL RELAY' : 'OBSERVATORY',
        256,
        y + 77,
        i ? 41 : 39,
        shell,
        'Georgia,serif',
        400,
        381,
        2,
      )
      type(i ? 'PHOTOGRAPH A PLANET' : 'B E L L W E T H E R', 256, y + 103, 13, brass, 'Arial', 600, 322, 2)
      for (let x of [43, 469]) {
        circle(x, y + 64, 13, brass, 1.9)
        for (let j = 0; j < 8; j++) {
          const a = (tau * j) / 8
          poly(
            [
              [x + cos(a) * 6, y + 64 + sin(a) * 6],
              [x + cos(a) * (j % 2 ? 17 : 23), y + 64 + sin(a) * (j % 2 ? 17 : 23)],
            ],
            shell,
            1.8,
          )
        }
      }
    }
  })
}
export function plaque(b, i, x, y, z, w, h) {
  b.quad(
    [x - w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y - h * 0.5, z],
    [x + w * 0.5, y + h * 0.5, z],
    [x - w * 0.5, y + h * 0.5, z],
    0xffffff,
    i ? S.cityLight : S.city,
    w,
    h,
  )
  let l = 1539 / 2048,
    r = 2045 / 2048,
    v = (130 - 128 * i) / 4096,
    u = (254 - 128 * i) / 4096
  remap(b, l, v, r, v, r, u, l, u)
}
export const transitRooms = { transitArc: arcade, transitDoor: passage, flute: arris }
export function rotundaDraw(draw) {
  for (let [key, f] of Object.entries(transitRooms)) {
    draw(key, f, [
      [2, 19.347, 7.613, 0, 0],
      [1, 71.143, 31.386, 27.718, 16.31],
      [0, 883, 511, 227, 112],
    ])
  }
}
