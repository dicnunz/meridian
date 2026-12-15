// All the paving, water, camera limits and keel contacts refer to
// the same rounded rectangle. The top is level despite the sloped park.
import { M, jewel, tau } from '../../bell/iron.js'
import { pipe, turned, pathOf } from '../../craft.js'
import { S } from '../patina.js'
import { bm, brass, gold, chrome, black, flame, iron, rope, grey } from './works.js'
import { navy, bone, teak, scarlet, azure } from './club.js'
import { boatMark } from './pennant.js'
import { waterLine, boundary } from './channel.js'
const { sin, cos, hypot, PI } = Math
const { x: X, z: Z, r: R } = boundary
const trim = 0xfce6c2,
  stone = 0xc3aa83,
  lapis = 0x18596a,
  blue = 0x228896,
  cocoa = 0x704132
export const podiums = [
  [0, Z + 0.332, 0],
  [0, -Z - 0.332, PI],
  [X + 0.332, 0, PI * 0.5],
  [-X - 0.332, 0, -PI * 0.5],
]
export function basinSite(plan, s) {
  plan.basin = s
  s.place('coping')
  s.place('regattaWater', 0, waterLine)
  s.wall(0, 0, 2 * (X + 0.692), 2 * (Z - R), 0.697, 0, -0.457)
  s.wall(0, 0, 2 * (X - R), 2 * (Z + 0.692), 0.697, 0, -0.457)
  for (let e of bm) {
    for (let j = -4; j <= 4; j++) {
      if (j === 0) continue
      const x = e * (X + 0.332),
        z = j * 7.056
      s.place('basinLight', x, 0, z, e * PI * 0.5)
      s.post(x, z, 0.214, 1.249)
      s.light(x, 1.026, z, 0.416)
    }
    for (let t of bm) {
      s.post(e * (X - R), t * (Z - R), R + 0.691, 0.69, -0.519)
      const x = e * 4.736,
        z = t * (Z + 0.329)
      s.place('basinLight', x, 0, z, t === 1 ? 0 : PI)
      s.post(x, z, 0.216, 1.251)
      s.light(x, 1.027, z, 0.416)
    }
  }
  for (let [x, z, a] of podiums) {
    s.place('remote', x, 0, z, a)
    s.wall(x, z, 1.731, 0.712, 1.744, a, -0.418)
    s.light(x, 1.389, z, 0.801)
    s.shade(x, z, 1.338, 0.632)
  }
  const rim = outline(16, 0.543, 8)
  for (let [x, z] of rim) s.shade(x, z, 0.956, 0.398)
  for (let i = 0; i < 4; i++) s.place('sloop', 0, waterLine, 0, 0, -13, 0.175, 0.531, 0.535, i)
  for (let i = 0; i < 9; i++) s.place('portBuoy', 0, waterLine, 0, 0, -14, 0.154, 0.431, 0.767, i)
}
function outline(n, d, rects) {
  const pts = []
  for (let j = 0; j < 4; j++) {
    const v = j * PI * 0.5
    const x = (j < 2 ? 1 : -1) * (X - R),
      z = (j === 0 || j === 3 ? 1 : -1) * (Z - R)
    for (let i = 0; i <= n; i++) {
      const a = v + (PI * 0.5 * i) / n
      pts.push([x + (R + d) * sin(a), z + (R + d) * cos(a)])
    }
    const seg = j % 2 ? rects : rects * 5
    const [u, w] = pts.at(-1)
    for (let i = 1; i < seg; i++) {
      const t = 1 - (2 * i) / seg
      pts.push([j % 2 ? u * t : u, j % 2 ? w : w * t])
    }
  }
  return pts
}
function rim(b, k) {
  const n = [6, 14, 27][k],
    q = [1, 3, 6][k]
  // In section, an inward-facing glazed tile, a warm stone capping
  // and a little brass tide line just above the water.
  const section = k
    ? [
        [0, 0.361, lapis, M.ceramic],
        [0, 0.527, azure, M.ceramic],
        [-0.008, 0.559, bone, M.ceramic],
        [0.027, 0.568, grey, M.concrete],
        [-0.036, 0.582, grey, S.marble],
        [-0.036, 0.636, trim, M.lime],
        [0.005, 0.679, trim, S.marble],
        [0.088, 0.686, navy, M.ceramic],
        [0.157, 0.689, brass, M.brass],
        [0.182, 0.689, trim, S.marble],
        [0.529, 0.689, lapis, M.ceramic],
        [0.566, 0.689, stone, S.marble],
        [0.682, 0.671, stone, S.marble],
        [0.714, 0.631, stone, S.marble],
        [0.71, 0.573, cocoa, M.concrete],
        [0.673, 0.546, blue, M.ceramic],
        [0.673, 0.522, lapis, S.stack],
        [0.673, 0.137, stone, M.concrete],
        [0.688, -0.487],
      ]
    : [
        [0, 0.338, lapis, M.ceramic],
        [0, 0.674, bone, S.marble],
        [0.692, 0.674, lapis, S.stack],
        [0.692, -0.411],
      ]
  let prev
  for (let j = 0; j < section.length; j++) {
    const [width, h] = section[j]
    const list = outline(n, width, q)
    if (prev) {
      const [depth, y, c, m] = section[j - 1]
      let dy = hypot(h - y, depth - width)
      for (let i = 0; i < list.length; i++) {
        const next = (i + 1) % list.length
        const [x, z] = prev[i],
          [u, v] = prev[next]
        b.quad(
          [x, y, z],
          [u, y, v],
          [list[next][0], h, list[next][1]],
          [list[i][0], h, list[i][1]],
          c,
          m,
          hypot(x - u, z - v),
          dy,
        )
      }
    }
    prev = list
  }
  if (k === 2) {
    // Cross joints in the coping, with drain grates at regular intervals.
    const inside = outline(n, 0.011, q * 2),
      outside = outline(n, 0.652, q * 2)
    for (let j = 0; j < inside.length; j++) {
      const [x, z] = inside[j],
        [u, v] = outside[j]
      b.beam([x, 0.681, z], [u, 0.681, v], 0.021, grey, M.concrete)
    }
    for (let e of bm)
      for (let j = -6; j <= 6; j++) {
        const x = e * (X + 0.351),
          z = j * 4.287
        if (!j) continue
        b.box(x, 0.69, z, 0.261, 0.024, 0.573, navy, M.iron)
        for (let i = -5; i <= 5; i++) b.box(x, 0.706, z + i * 0.047, 0.216, 0.016, 0.024, brass, M.brass)
      }
  }
}
function lamp(b, k) {
  const n = k === 2 ? 14 : k ? 9 : 5
  b.tube(0, 0.658, 0, 0.161, 0.502, navy, M.iron, n)
  b.tube(0, 0.877, 0, 0.173, 0.221, flame, M.bulb, n)
  b.tube(0, 1.093, 0, 0.196, 0.103, navy, M.iron, n)
  if (!k) return
  turned(
    b,
    0,
    0.673,
    0,
    [
      [0.241, 0],
      [0.238, 0.081],
      [0.157, 0.098],
    ],
    brass,
    M.brass,
    n,
  )
  jewel(b, 0, 1.174, 0, 0.161, 0.084, brass, M.brass, n, k === 2 ? 4 : 3)
  for (let i = 0; i < 6; i++) {
    const a = (tau * i) / 6
    b.tube(0.181 * sin(a), 0.837, 0.181 * cos(a), 0.017, 0.278, navy, M.iron, 5)
  }
}
function helm(b, k) {
  b.box(0, 1.034, 0, 1.647, 0.799, 0.609, navy, M.wood)
  b.box(0, 0.763, 0, 1.728, 0.134, 0.703, teak, M.wood)
  b.box(0, 1.411, 0, 1.751, 0.093, 0.708, brass, M.brass)
  b.box(0, 1.113, 0.31, 1.544, 0.49, 0.073, gold, M.brass)
  boatMark(b, 1, 0, 1.134, 0.351, 1.492, 0.373)
  if (!k) return
  for (let e of bm) {
    b.box(e * 0.809, 1.128, 0.211, 0.089, 0.519, 0.232, teak, M.wood)
    b.box(e * 0.593, 1.459, 0, 0.311, 0.047, 0.473, navy, M.iron)
    for (let i = 0; i < 3; i++) {
      b.tube(
        e * 0.593,
        1.477,
        0.142 * (i - 1),
        0.043,
        0.052,
        i === 1 ? flame : scarlet,
        i === 1 ? M.bulb : M.paint,
        9,
      )
    }
  }
  b.box(0, 1.478, 0.0, 0.827, 0.081, 0.502, black, M.iron)
  b.box(0, 1.526, -0.036, 0.746, 0.024, 0.344, grey, M.steel)
  b.box(0, 1.556, -0.121, 0.221, 0.031, 0.104, 0x7bc4b3, M.bulb)
  b.tube(0, 1.484, -0.202, 0.017, 0.557, chrome, M.steel, 5)
  jewel(b, 0, 2.038, -0.202, 0.029, 0.035, scarlet, M.paint, 8, 4)
  for (let e of bm) {
    const x = e * 0.241
    b.tube(x, 1.501, 0.044, 0.098, 0.073, black, M.rubber, 12)
    b.tube(x, 1.565, 0.044, 0.024, 0.117, chrome, M.steel, 9)
    jewel(b, x, 1.682, 0.044, 0.054, 0.046, navy, M.iron, 9, 4)
    if (k === 2) {
      for (let y of [1.494, 1.738, 1.941]) b.tube(0, y, -0.202, 0.021, 0.024, black, M.iron, 7)
      for (let j = 0; j < 4; j++) {
        b.tube(e * 0.057, 1.542, 0.012 + j * 0.038, 0.014, 0.018, j === 1 ? scarlet : bone, M.paint, 6)
      }
      for (let t of bm) jewel(b, e * 0.712, 1.128 + 0.136 * t, 0.356, 0.022, 0.022, brass, M.brass, 7, 4)
    }
  }
  if (k === 2)
    pipe(
      b,
      pathOf(24, (t) => [-0.29 * cos(t * PI), 1.449 - 0.028 * sin(t * PI), 0.291 + 0.038 * sin(t * PI)]),
      0.029,
      rope,
      M.wood,
      6,
    )
}
function mirror(b, k) {
  const line = outline(k === 2 ? 28 : k ? 14 : 6, 0.076, 1)
  for (let i = 0; i < line.length; i++) {
    const [x, z] = line[i],
      [u, v] = line[(i + 1) % line.length]
    b.quad([0, 0, 0], [x, 0, z], [u, 0, v], [0, 0, 0], bone, M.pond)
  }
}
export const basinParts = { coping: rim, basinLight: lamp, regattaWater: mirror, remote: helm }
export function installBasin(draw, water) {
  for (let [key, b] of Object.entries(basinParts)) {
    const large = b === rim || b === mirror
    draw(
      key,
      b,
      [
        [2, large ? 21 : 8.284, large ? 5.41 : 4.134, 0, 0],
        [1, large ? 87 : 24.763, large ? 57 : 11.234, large ? 0 : 10.754, large ? 0 : 5.11],
        [0, large ? 671 : 134, large ? 361 : 67, b === mirror ? 0 : 153, b === mirror ? 0 : 81],
      ],
      b === mirror ? water : undefined,
      b === mirror ? { order: 0.228 } : undefined,
    )
  }
}
