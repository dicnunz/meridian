import { islands, quay, tarmac, lane, compass, outlines, beacon } from './book.js'
import { streets, pose } from './lots.js'
import {
  pale,
  stone,
  chalk,
  sand,
  iron,
  gilt,
  cream,
  amber,
  blue,
  cedar,
  red,
  teal,
  oiled,
  slate,
} from './joiner.js'
const { abs, hypot, max, min, ceil, cos, sin, PI, atan2 } = Math
const surface = [0xb4a58f, 0xb39f83, 0xb29e85, 0xb8a389, 0xafa28e, 0xac9c8b]
const skirt = [0x865f46, 0x98785f, 0xb29274, 0x7e695b, 0xaa8b70]
function pitch(F, x0, z0, x1, z1) {
  const n = ceil((x1 - x0) / 11.671)
  for (let j = 0; j < n; j++) {
    const a = x0 + ((x1 - x0) * j) / n,
      b = x0 + ((x1 - x0) * (j + 1)) / n
    F.quad([a, tarmac, z1], [b, tarmac, z1], [b, tarmac, z0], [a, tarmac, z0], 0x625f5a, 9)
    const p = F.st
    p.splice(p.length - 8, 8, a, z1, b, z1, b, z0, a, z0)
  }
}
function top(F, o) {
  const w = o.w,
    d = o.d,
    c = o.cut
  // Cast the curb flush into the bridge abutment. Constrain long spans
  // in X on the curved world so that doors, drains and heels make contact.
  pitch(F, -w, -lane, -lane, lane)
  pitch(F, lane, -lane, w, lane)
  pitch(F, -lane, -d, lane, d)
  const color = surface[o.id % surface.length]
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const k = lane + 0.16,
        n = ceil((w - c - k) / 11.751)
      for (let j = 0; j <= n; j++) {
        const x = j === n ? w - c : k + ((w - c - k) * j) / n
        const y = j === n ? w : k + ((w - c - k) * (j + 1)) / n
        const v = j === n ? d - c : d
        F.quad(
          [a * x, quay, b * k],
          [a * y, quay, b * k],
          [a * y, quay, b * v],
          [a * x, quay, b * d],
          color,
          8,
        )
        if (!F.mid) continue
        F.quad(
          [a * x, tarmac, b * lane],
          [a * y, tarmac, b * lane],
          [a * y, quay, b * k],
          [a * x, quay, b * k],
          stone,
          17,
          y - x,
          0.168,
        )
        F.patch(a * (x + y) * 0.5, quay + 0.012, b * (k + 0.231), y - x, 0.462, sand, 17)
        if (F.detail) {
          for (const away of [k + 2.55, d - 2.63]) {
            const end = away > d - 3 && j === n ? x + min(c, 1.27) : y
            F.patch(a * (x + end) * 0.5, quay + 0.014, b * away, end - x, 0.339, 0x65544b, 17)
            for (const stripe of [-0.202, 0.202])
              F.patch(a * (x + end) * 0.5, quay + 0.015, b * (away + stripe), end - x, 0.061, 0xf1d6a4, 17)
          }
        }
      }
      if (F.mid) {
        F.quad(
          [a * lane, tarmac, b * lane],
          [a * lane, tarmac, b * d],
          [a * k, quay, b * d],
          [a * k, quay, b * k],
          stone,
          17,
          d - lane,
          0.168,
        )
        F.patch(a * (k + 0.231), quay + 0.011, b * (k + d) * 0.5, 0.462, d - k, sand, 17)
        if (F.detail) {
          for (const away of [k + 2.55, w - 2.63]) {
            const end = away > w - 3 ? d - c + 1.271 : d
            F.patch(a * away, quay + 0.013, b * (k + end) * 0.5, 0.339, end - k, 0x65544b, 17)
            for (const stripe of [-0.202, 0.202])
              F.patch(a * (away + stripe), quay + 0.016, b * (k + end) * 0.5, 0.061, end - k, 0xf1d6a4, 17)
          }
        }
      }
      if (F.detail) {
        // Storm drain, cast cover and cheek plates. The tapered corner
        // leads into a ribbed tactile ramp at the crosswalk.
        F.patch(a * 8.3, quay + 0.028, b * 5.099, 2.721, 0.841, 0xcba052, 1)
        F.patch(a * 5.109, quay + 0.025, b * 8.22, 0.891, 2.86, 0xcba052, 1)
        for (let q = 0; q < 2; q++) {
          const first = q === 0 ? a : b,
            last = q === 0 ? b : -a
          const old = F.pivot(0, 0, 0, q === 0 ? 0 : -PI * 0.5)
          for (let r = 0; r < 14; r++)
            F.patch((7 + r * 0.194) * first, quay + 0.034, last * 5.121, 0.058, 0.721, 0xebc268, 1)
          const u = first * 13.893,
            z = last * 4.162
          F.patch(u, tarmac + 0.013, z, 0.842, 0.52, 0x151911, 0)
          for (let j = -5; j <= 5; j++) F.patch(u + 0.075 * j, tarmac + 0.021, z, 0.047, 0.493, 0x4d4840, 1)
          F.origin(...old)
        }
      }
    }
}
function facing(F, x, z, a, b, c, from, to, noFender, lip = true) {
  const u = a - x,
    v = b - z,
    w = hypot(u, v),
    old = F.pivot(x + u * 0.5, 0, z + v * 0.5, atan2(-v, u))
  const n = ceil(w / 14)
  const coping = (l, r) => {
    const pieces = max(1, ceil((r - l) / 11))
    for (let j = 0; j < pieces; j++) {
      const length = (r - l) / pieces,
        t = l + length * (j + 0.5)
      F.box(t, quay - 0.113, -0.244, length, 0.328, 0.69, 0xc6b89f, 17)
      if (F.detail) {
        F.box(t, quay - 0.431, -0.102, length, 0.138, 0.238, 0x706055, 17)
        F.box(t, quay - 0.375, 0.025, length, 0.054, 0.051, stone, 17)
      }
    }
  }
  for (let j = 0; j < n; j++) {
    const t = -w * 0.5 + (w * (j + 0.5)) / n
    F.wall(t, -32, 0, w / n, quay + 32, c, 6)
  }
  if (F.mid && lip) {
    if (from === undefined) coping(-w * 0.5, w * 0.5)
    else {
      if (from > -0.5 * w) coping(-w * 0.5, from)
      if (to < 0.5 * w) coping(to, w * 0.5)
    }
  }
  if (!noFender && F.mid && w > 30) {
    const n = ceil(w / 17)
    for (let j = 0; j < n; j++) {
      const t = w * ((j + 0.5) / n - 0.5)
      if (from !== undefined && t > from - 1 && t < to + 1) continue
      F.box(t, 1.179, 0.164, 0.321, 3.314, 0.328, 0x56412d, 2)
      F.box(t, 2.758, 0.164, 0.357, 0.228, 0.365, 0x433d35, 1)
      if (F.detail) {
        F.box(t, 0.59, 0.168, 0.347, 0.172, 0.36, 0x3a4137, 1)
        F.box(t, 2.324, 0.168, 0.359, 0.125, 0.374, 0x25353a, 1)
        for (let k = 0; k < 3; k++) F.box(t, 1.028 + 0.36 * k, 0.341, 0.118, 0.135, 0.031, 0xa68e67, 1)
        if (j === 0 || j === n - 1) {
          const x0 = t + (j === 0 ? 1 : -1) * 1.93
          for (const side of [-1, 1]) {
            F.box(x0 + side * 0.293, 1.481, 0.213, 0.054, 3.832, 0.079, iron, 1)
            for (let k = 0; k < 5; k++)
              F.box(x0 + side * 0.293, k * 0.71 + 0.411, 0.104, 0.047, 0.052, 0.222, iron, 1)
          }
          for (let k = 0; k < 11; k++) F.box(x0, 0.018 + k * 0.295, 0.222, 0.561, 0.038, 0.063, 0x906d41, 1)
        }
      }
    }
  }
  F.origin(...old)
}
function frontage(F, o) {
  top(F, o)
  const points = outlines(o)
  const c = skirt[o.id % skirt.length]
  for (let j = 0; j < 8; j++) {
    const k = j >> 1,
      link = !(j % 2) && o.links[k]
    const [x, z] = points[(j + 1) & 7],
      [a, b] = points[j]
    // The clockwise outline has land on its right in map space.
    // Reverse it so local +Z points out over the water.
    facing(F, x, z, a, b, c, link ? -7.49 : undefined, link ? 7.49 : undefined, j % 2)
    if (!link && j % 2 === 0) {
      const [nx, nz] = compass[k]
      const old = F.pivot(nx * (o.w - 0.856), quay, nz * (o.d - 0.856), PI - k * PI * 0.5)
      F.box(0, 0.494, 0, 14.53, 0.912, 0.383, 0xaa9071, 17)
      F.box(0, 1.019, 0, 14.63, 0.173, 0.5, 0xdec9a2, 17)
      if (F.mid) {
        F.box(0, 0.752, 0, 14.61, 0.148, 0.421, 0x765442, 17)
        for (let n = -2; n <= 2; n++) {
          F.box(n * 3.52, 0.621, 0, 0.533, 1.256, 0.514, sand, 17)
          F.box(n * 3.52, 1.272, 0, 0.618, 0.165, 0.61, pale, 17)
        }
      }
      F.origin(...old)
    }
  }
}
function base(f) {
  const b = beacon
  f.turned(
    0,
    -5 - b.foot,
    0,
    [
      [0, b.r - 0.53],
      [4.861, b.r, 0x716559, 6],
      [8.332, b.r, 0x93725a, 6],
      [8.38, b.r + 0.236, 0xa59686, 17],
      [8.62, b.r + 0.236, sand, 17],
      [8.793, b.r, stone, 17],
      [8.793, 0, stone, 8],
    ],
    f.mid ? 96 : 40,
  )
  const start = b.r - 0.25,
    last = -85 - b.z,
    w = 2.535
  const h = quay - b.foot
  f.quad([-w, 0, start], [w, 0, start], [w, h, last], [-w, h, last], 0xae9276, 8)
  for (let k of [-1, 1]) {
    f.quad(
      [k * w, -0.6, start],
      [k * w, 0, start],
      [k * w, h, last],
      [k * w, h - 0.6, last],
      stone,
      17,
      last - start,
      0.58,
    )
    f.beam([k * 2.33, 1, start], [k * 2.33, 1 + h, last], 0.114, iron, 1)
    if (f.mid) {
      f.beam([k * 2.33, 0.46, start], [k * 2.33, 0.46 + h, last], 0.061, iron, 1)
      for (let j = 0; j <= 18; j++)
        f.box(k * 2.33, 0.49 + (h * j) / 18, start + ((last - start) * j) / 18, 0.091, 1, 0.091, iron, 1)
    }
  }
}
export function quays(add) {
  for (const o of islands)
    add(
      'wall' + o.id,
      (f) => frontage(f, o),
      [pose(o.x, 0, o.z, 0, 0xffffff, o.id)],
      [69, 371, 6900],
      [27, 186, 5850],
      { order: 0.027, noCast: true },
    )
  add('footing', base, [pose(beacon.x, beacon.foot, beacon.z)], [346, 4157], [193, 3343])
}
