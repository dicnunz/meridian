import { ground } from '../land.js'
import { dressing, common } from './bearings.js'
import { aisle, stalls, gap, lastZ } from './sites.js'
import { ink as C, finish as M, inc, along } from './iron.js'
import { tickets } from './press.js'
import { banner } from './gateway.js'

const { sin, cos, PI } = Math
const r = C.red,
  b = C.brass,
  g = M.brass,
  k = C.gold,
  i = C.ivory,
  w = C.white,
  o = C.spruce
const paint = M.tint,
  canvas = M.canvasTint
const cx = 3.082,
  cz = 2.327,
  eave = 3.087
const turn = 1.928
// Each roof is cut out of alternating strips sewn to a pitched ridge.
// A modest curve carries highlights around the rolled scallops of the
// overhang. The valance is two-sided, including above the counter.
function striped(F, a, d, width) {
  const fine = F.joinery,
    middle = F.relief
  const gores = width > 5 ? 15 : 11
  const across = width > 5
  const edge = (t) => along(a, d, t)
  const high = (p) => [p[0] * 0.51, eave + 1.196, 0]
  const center = high(a)
  for (let j = 0; j < gores; j++) {
    const h = j / gores,
      l = (j + 1) / gores
    const low = edge(h),
      right = edge(l)
    const left = across ? high(low) : center
    const far = across ? high(right) : center
    const colour = j % 2 ? i : w
    const mat = j % 2 ? M.canvasLit : canvas
    let start = low,
      end = right
    const n = fine ? 5 : middle ? 2 : 1
    const at = (u, t) => {
      const p = along(u, t, v)
      p[1] -= 0.19 * sin(PI * v)
      return p
    }
    let v = 0
    for (let u = 1; u <= n; u++) {
      v = u / n
      const A = at(low, left),
        B = at(right, far)
      F.quad(start, end, B, A, colour, mat, width / gores, 2.772 / n, 1.037 - 0.047 * v)
      if (fine) F.beam(start, A, 0.0132, C.ivory, M.canvasLit)
      start = A
      end = B
    }
    const h0 = inc(low, 0, -0.173),
      h1 = inc(right, 0, -0.173)
    F.quad(low, right, h1, h0, colour, mat, width / gores, 0.174)
    if (middle) {
      F.bulb(inc(low, 0, -0.106, a[2] > 2.32 ? 0.038 : 0), 0.047, C.bulb, 1, 0.93, h)
      const n = fine ? 8 : 3
      let prev = h0
      for (let q = 1; q <= n; q++) {
        const v = q / n
        const x = inc(along(h0, h1, v), 0, -0.163 * sin(PI * v) ** 0.743, 0.025 * sin(PI * v))
        const l = along(h0, h1, (q - 1) / n),
          r = along(h0, h1, v)
        F.quad(prev, x, r, l, colour, mat, width / (gores * n), 0.173)
        if (fine) F.beam(prev, x, 0.021, b, g)
        prev = x
      }
    }
  }
  F.beam(a, d, 0.071, C.cream)
  if (middle) F.beam(a, center, 0.062, b, g)
}
export function canopy(F) {
  const mid = F.relief,
    fine = F.joinery
  for (let s of [-1, 1]) {
    striped(F, [-cx * s, eave, cz * s], [cx * s, eave, cz * s], cx * 2)
    striped(F, [cx * s, eave, cz * s], [cx * s, eave, -cz * s], cz * 2)
  }
  F.beam([-1.641, 4.271, 0], [1.641, 4.271, 0], 0.126, k, g)
  for (let s of [-1, 1]) {
    const x = s * 1.541
    F.rod([x, 4.197, 0], [x, 5.098, 0], 0.034, b, g, mid ? 7 : 4, false)
    if (mid) F.ellipsoid([x, 5.113, 0], 0.079, 0.087, 0.079, k, M.brassLit, 8, 5)
    if (s === 1 || mid) banner(F, x, 4.994, 0, 0.892, 0.456, s === 1 ? r : o)
  }
  if (!mid) return
  for (let s of [-1, 1])
    for (let u of [-1, 1]) {
      F.beam([s * 2.68, eave - 0.247, u * 1.875], [s * cx, eave, u * cz], 0.058, i)
      if (fine) F.beam([s * 2.64, eave - 0.016, u * 1.84], [s * 1.631, 4.271, 0], 0.063, C.gun, M.steel)
    }
  // A canvas fly with braided ties over both side walls.
  for (let s of [-1, 1]) {
    const x = s * 2.801
    const l = [x, 2.972, -1.962],
      j = [x, 2.972, 1.917]
    const n = fine ? 23 : 7
    const at = (v) => [x - s * 0.087 * sin(9 * v * PI), 1.324 + 0.251 * sin(v * PI), l[2] + v * 3.88]
    for (let u = 0; u < n; u++) {
      const a = u / n,
        b = (u + 1) / n
      F.quad(at(a), at(b), along(l, j, b), along(l, j, a), w, canvas, 3.88 / n, 1.693)
      if (fine) F.beam(at(a), at(b), 0.042, k, g)
    }
    F.beam(l, j, 0.103, i)
  }
}
export function counter(F) {
  const mid = F.relief,
    fine = F.joinery
  F.box(0, 0.452, 1.923, 5.607, 1.129, 0.116, w, paint)
  F.box(0, 0.452, -1.906, 5.607, 1.119, 0.125, w, paint)
  F.box(0, -0.064, 0.003, 5.743, 0.219, 4.087, C.steel, M.steel)
  F.box(0, 0.963, 1.799, 5.796, 0.105, 0.541, i, M.wood)
  for (let s of [-1, 1]) F.box(s * 2.75, 0.49, 0, 0.117, 1.032, 3.946, w, paint)
  F.box(0, 1.989, -1.958, 5.612, 2.113, 0.109, w, M.velvetTint)
  F.box(0, 2.872, -1.976, 5.793, 0.249, 0.163, i)
  for (let s of [-1, 1]) {
    const x = s * 2.706
    F.box(x, 1.973, turn, 0.142, 2.058, 0.144, i)
    if (!mid) continue
    F.box(x, 1.978, -turn, 0.147, 2.087, 0.161, i)
    F.beam([x, 2.34, turn], [s * 2.12, 2.964, turn], 0.059, k, g)
    F.beam([x, 2.361, turn], [x, 2.991, turn - 0.831], 0.063, b, g)
    F.box(s * 2.818, 0.551, 0, 0.053, 0.651, 3.96, w, paint)
    F.box(s * 2.846, 0.972, 0.06, 0.042, 0.063, 3.995, b, g)
    F.box(s * 2.803, 1.398, -0.019, 0.088, 0.773, 3.84, w, M.velvetTint)
    F.box(s * 2.81, 1.803, 0, 0.218, 0.058, 3.953, b, g)
    F.box(s * 2.761, 1.093, turn, 0.26, 0.121, 0.239, b, g)
    for (let y of [0.23, 0.815, 1.171, 2.71]) {
      F.box(x, y, turn, 0.196, 0.071, 0.201, k, g)
    }
  }
  F.box(0, 3.433, 2.264, 3.481, 1.14, 0.169, b, g)
  F.board(0, 3.435, 2.359, 3.363, 1.039, tickets.booth(0), 1, M.stall)
  if (!mid) return
  F.box(0, 0.542, 1.998, 5.49, 0.614, 0.053, w, paint)
  F.box(0, 0.521, 2.042, 2.529, 0.452, 0.057, b, g)
  F.board(0, 0.521, 2.079, 2.45, 0.376, tickets.strip(0), 1, M.script)
  F.box(0, 1.004, 1.786, 5.779, 0.049, 0.612, w, M.wood)
  F.box(0, 0.947, 2.053, 5.788, 0.069, 0.074, b, g)
  F.box(0, 2.974, 1.84, 5.677, 0.106, 0.126, w, paint)
  F.box(0, 2.992, 0.131, 5.632, 0.108, 0.104, C.wood, M.wood)
  F.box(0, 2.914, 0.134, 3.38, 0.032, 0.098, C.white, M.lit)
  F.box(0, 2.782, -1.888, 5.62, 0.076, 0.061, C.brass, g)
  for (let s of [-1, 1]) {
    F.beam([s * 1.277, 2.928, 1.814], [s * 1.277, 3.974, 2.218], 0.067, C.gun, M.steel)
    const y = 3.43 + s * 0.549
    F.bulbs([-1.674, y, 2.38], [1.674, y, 2.38], fine ? 18 : 10, 0.064, C.bulb, 3, 0.934, 0.121 * s)
    F.bulbs([1.691 * s, 2.874, 2.38], [1.691 * s, 3.976, 2.38], fine ? 6 : 3, 0.062, C.bulb, 2, 0.632)
    F.box(s * 1.979, 0.543, 2.031, 1.174, 0.457, 0.047, i)
    F.box(s * 1.979, 0.543, 2.062, 1.104, 0.391, 0.044, w, paint)
    F.bulbs(
      [s * 2.666, 1.32, 2.035],
      [s * 2.666, 2.746, 2.035],
      fine ? 11 : 6,
      0.051,
      C.bulb,
      1,
      0.355,
      s * 0.25,
    )
  }
  const mx = -2.211,
    my = 1.84,
    mz = 1.89
  F.box(mx, my, mz, 0.79, 0.96, 0.066, b, g)
  F.board(mx, my, mz + 0.039, 0.722, 0.89, tickets.list(0), 1, M.menu)
  for (let s of [-1, 1]) F.beam([mx + s * 0.317, my + 0.451, mz], [mx + s * 0.317, 2.977, mz], 0.019, b, g)
  if (!fine) return
  // Nail heads, apron boards, chamfers, pole spirals and lamp shades.
  for (let j = 0; j < 23; j++) F.box((j - 11) * 0.24, 0.506, 2.027, 0.013, 0.636, 0.016, C.gun)
  for (let y of [0.206, 0.874]) F.box(0, y, 2.047, 5.66, 0.038, 0.061, k, g)
  for (let s of [-1, 1]) {
    const x = 1.979 * s,
      y = 0.543,
      z = 2.099
    F.ring([x, y, z], 0.092, 0.136, k, g, 18)
    F.ellipsoid([x, y, z], 0.072, 0.078, 0.034, C.cream, M.brassLit, 12, 6)
    for (let a of [-1, 1]) {
      for (let j = 0; j < 5; j++) {
        F.box(x + a * (0.186 + 0.062 * j), y, z, 0.034, 0.282 - j * 0.043, 0.02, k, g)
      }
      F.box(s * 2.648, 2.137, turn + a * 0.102, 0.037, 1.613, 0.021, b, g)
    }
    for (let y of [0.143, 0.852, 1.107, 2.935])
      for (let x of [s * 0.763, s * 1.797, s * 2.513]) F.rod([x, y, 2.043], [x, y, 2.073], 0.031, b, g, 7)
    for (let n = 0; n < 43; n++) {
      const at = (q) => [
        s * 2.706 + 0.106 * sin(0.46 * q),
        1.083 + 0.0432 * q,
        turn + 0.106 * cos(0.46 * q),
      ]
      F.beam(at(n), at(n + 1), 0.024, C.red)
    }
    for (let x of [s * 2.513, s * 1.954]) {
      F.rod([x, 2.317, -0.584], [x, 3.417, -0.584], 0.013, C.black, M.rubber, 5, false)
      F.spin(
        [x, 2.262, -0.584],
        [
          [0, 0.186],
          [0.047, 0.173, w, paint],
          [0.143, 0.082, w, paint],
          [0.168, 0.042, k, g],
        ],
        b,
        g,
        12,
      )
      F.ellipsoid([x, 2.266, -0.584], 0.062, 0.087, 0.062, C.bulb, M.lit, 9, 5)
      F.bulb([x, 2.193, -0.566], 0.062, C.bulb)
    }
  }
}
// Pitch, weight and slack taken at equal distances along the span.
// Front and back have different amounts of sag. A second wire carries
// the bulbs, so cords never run through the pointed ends of the flags.
function festoon(F) {
  const fine = F.joinery,
    mid = F.relief
  const width = 14.771
  const colours = [r, i, C.ocean, k, 0x47818b, r, i, C.spruce, 0xe88232]
  const at = (t, y = 0, dz = 0) => [
    (t - 0.5) * width,
    4.944 - 1.136 * 4 * t * (1 - t) + y,
    0.211 * sin(PI * t) + dz,
  ]
  for (let s of [-1, 1]) {
    const x = s * width * 0.5
    F.rod([x, 2.965, -0.064], [x, 5.269, -0.064], 0.047, C.steel, M.steel, mid ? 8 : 4, false)
    F.bulb([x, 5.303, -0.064], 0.069, C.fire, 1, 0.579)
    if (mid) {
      F.ellipsoid([x, 5.28, -0.064], 0.084, 0.092, 0.084, k, g, 10, 7)
      F.beam([x, 4.392, -0.064], [x + 1.433 * s, 3.161, -0.064], 0.043, C.gun, M.steel)
    }
  }
  const n = mid ? 21 : 13
  for (let j = 0; j < n; j++) {
    const a = j / n,
      h = (j + 1) / n,
      u = at(a),
      v = at(h)
    F.beam(u, v, 0.027, C.black, M.rubber)
    const l = at(a + 0.101 / n),
      r = at(h - 0.102 / n)
    const m = at((a + h) * 0.5, -0.581 + 0.067 * sin(j * 0.512), 0.146 * cos(j * 0.97))
    const centre = inc(along(l, r), 0.025, -0.051, 0.092)
    let c = colours[(j * 5 + 3) % colours.length]
    F.quad(l, centre, m, m, c, M.canvasLit, 0.304, 0.56)
    F.quad(centre, r, m, m, c, M.canvasLit, 0.304, 0.56, 0.894)
    if (mid) {
      const x = at(a, 0.16, 0.16),
        z = at(h, 0.16, 0.16)
      F.beam(x, z, 0.016, C.black)
      const y = inc(x, 0, -0.132)
      if (fine) {
        F.rod(x, y, 0.024, C.slate, M.steel, 6, false)
        F.ellipsoid(y, 0.055, 0.081, 0.055, C.bulb, M.lit, 8, 6)
      }
      F.bulb(inc(y, 0, -0.038, 0.053), 0.068, C.bulb, 2, 0.928, j / n)
    } else F.bulb(inc(u, 0, 0.1), 0.079, C.bulb)
  }
}
export function marketPlan(add) {
  for (let q of stalls) q.y = ground(common.x + q.x, common.z + q.z) + 0.038
  const ropes = [0, 2, 3].map((j, index) => ({
    ...dressing(aisle, 110.441, lastZ - gap * j, 0, 0, index),
    flat: true,
  }))
  add('market', counter, stalls, [8.84, 37, 334], [5.42, 21, 186])
  add('pitches', canopy, stalls, [8.31, 34, 391], [4.52, 18, 217])
  add('bunting', festoon, ropes, [18, 47, 228], [8, 33, 127])
}
