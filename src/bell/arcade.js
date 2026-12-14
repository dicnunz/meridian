import { pivot, pipe, turned, pathOf } from '../craft.js'
import {
  C,
  M,
  PI,
  arc,
  blade,
  circle,
  flash,
  globeLamp,
  jewel,
  spline,
  plate,
  stud,
  fence,
} from './iron.js'

const sides = [-1, 1]
// The outer masonry is laid in running bond. Each window sits well
// behind a pair of stone colonnettes and an actual rebated head.
function lintel(B, x, y, z, r, h, above, w, d, c, m, n = 14) {
  for (let i = 0; i < n; i++) {
    const t = (i / n - 0.5) * PI,
      u = ((i + 1) / n - 0.5) * PI
    const at = (s, k) => [x + r * Math.sin(s), y + h * Math.cos(s), z + k * d * 0.5]
    for (const k of sides) {
      const a = at(t, k),
        b = at(u, k)
      B.quad(a, b, [b[0], above, b[2]], [a[0], above, a[2]], c, m, b[0] - a[0], above - y)
    }
    B.quad(at(t, 1), at(u, 1), at(u, -1), at(t, -1), c, m, r * (u - t), d)
  }
  if (w > 2 * r + 0.01)
    for (const k of sides)
      B.box(x + k * (r + w * 0.5) * 0.5, (above + y) * 0.5, z, w * 0.5 - r, above - y, d, c, m)
}
function soffit(B, y, r, h, z, w, col, mat) {
  arc(B, 0, y, z, r, h, 0.232, w, -PI / 2, PI / 2, col, mat, 16)
}
// A tall fanlight and brass astragals. Under the fan there is room
// for anything from a rail portal to an open pavement cafe.
function fan(B, W, y, r, h, z, c, n = 8) {
  if (W)
    for (let i = 0; i < n; i++) {
      const t = (i / n - 0.5) * PI,
        u = ((i + 1) / n - 0.5) * PI
      const point = (s) => [r * Math.sin(s), y + h * Math.cos(s), z]
      W.quad([0, y, z], point(u), point(t), [0, y, z], C.pane, M.pane, r * (u - t), h)
    }
  for (let i = 1; i < n; i++) {
    let t = (i / n - 0.5) * PI
    B.beam([0, y, z], [r * Math.sin(t), y + h * Math.cos(t), z], 0.061, c, M.iron)
  }
  B.box(0, y, z, r * 2, 0.153, 0.156, c, M.iron)
  arc(B, 0, y, z, r * 0.48, h * 0.48, 0.071, 0.092, -PI / 2, PI / 2, C.brass, M.brass, 12)
}
function wingWindows(stone, frame, glass, lower, glimpses, upper) {
  let W = 5.21
  if (lower) {
    fence(stone, 0, 0.53, 0, W, 1.06, 0.541, C.stone, M.block)
    stone.box(0, 1.114, 0, W + 0.076, 0.123, 0.763, C.warm, M.lime)
    stone.box(0, 0.19, 0, W + 0.062, 0.257, 0.732, C.marble, M.lime)
    plate(glass, 0, 3.218, 0.011, W, 4.166, C.pane, M.pane)
    stone.block(0, 3.236, 0, W, 4.337, 0.149)
    for (let k = -2; k <= 2; k++)
      frame.box(k * 0.864, 3.196, 0, k === 0 ? 0.115 : 0.07, 4.231, 0.133, C.iron, M.iron)
    for (let h of [1.262, 2.17, 3.577, 4.978, 5.264]) frame.box(0, h, 0, W, 0.074, 0.141, C.rail, M.iron)
    for (let side of sides) {
      frame.box(side * 2.54, 3.234, 0, 0.154, 4.199, 0.284, C.night, M.iron)
      frame.box(0, 4.514, side * 0.078, W, 0.081, 0.091, C.brass, M.brass)
    }
  } else {
    frame.box(0, 4.614, 0, W, 0.283, 0.362, C.iron, M.iron)
    flash(frame, 0, 4.751, 0.04, W, 0.061, 0.356)
    plate(glass, 0, 4.966, 0, W, 0.577, C.pane, M.pane)
    for (let i = -3; i <= 3; i++) frame.box(i * 0.712, 4.962, 0, 0.076, 0.574, 0.101, C.sage, M.iron)
  }
  // Guard the upper gallery even when the arcade below is open.
  stone.box(0, 5.754, 0, W, 0.963, 0.545, C.brick, M.brick)
  stone.box(0, 5.328, 0, W, 0.163, 0.728, C.warm, M.lime)
  stone.box(0, 6.17, 0, W, 0.236, 0.79, C.marble, M.lime)
  stone.box(0, 6.594, 0, W, 0.781, 0.304, C.rail, M.iron)
  flash(stone, 0, 6.444, 0.142, W, 0.118, 0.093)
  if (upper) stone.block(0, 8.322, 0, W, 4.52, 0.301)
  const y = 8.545,
    r = 2.444,
    h = 1.624
  plate(glass, 0, 7.75, 0, W, 1.61, C.pane, M.pane)
  for (let k = -2; k <= 2; k++) frame.box(k * 0.839, 7.75, 0, 0.096, 1.651, 0.171, C.iron, M.iron)
  fan(frame, glass, y, r, h, 0, C.iron)
  lintel(stone, 0, y, 0, r, h, 10.68, W, 0.416, C.brick, M.brick, 10)
  for (const k of sides) {
    soffit(frame, y, r + 0.039, h + 0.036, k * 0.219, 0.107, C.warm, M.lime)
    stone.box(k * 2.486, 7.738, 0, 0.251, 1.589, 0.638, C.warm, M.lime)
  }
  stone.box(0, 10.687, 0, W, 0.261, 0.749, C.marble, M.lime)
  frame.box(0, 10.852, 0, W, 0.064, 0.718, C.copper, M.brass)
}
function wingPier(B, x, z) {
  const s = Math.sign(x)
  fence(B, x, 5.358, z, 0.869, 10.716, 0.829, C.brick, M.brick)
  B.box(x, 0.678, z, 1.148, 1.355, 1.127, C.stone, M.block)
  B.box(x, 0.17, z, 1.238, 0.34, 1.237, C.marble, M.lime)
  B.box(x, 1.361, z, 1.194, 0.18, 1.184, C.warm, M.lime)
  B.box(x, 5.711, z, 1.037, 1.047, 1.027, C.stone, M.block)
  for (let h of [4.961, 5.283, 6.183, 8.586, 10.603]) B.box(x, h, z, 1.202, 0.217, 1.193, C.warm, M.lime)
  B.box(x, 10.839, z, 1.389, 0.287, 1.335, C.marble, M.lime)
  B.box(x, 10.986, z, 1.347, 0.052, 1.309, C.iron, M.iron)
  // External rainwater conductor fitted into its own stone head.
  B.tube(x + s * 0.515, 0.07, z, 0.117, 10.747, C.copper, M.copper, 8)
  for (const h of [0.32, 1.615, 4.124, 6.808, 9.754])
    B.tube(x + s * 0.515, h, z, 0.154, 0.125, C.brass, M.brass, 8)
}
function pilaster(B) {
  // A granite plinth, cast-metal torus, two-stage iron shaft and
  // bell-shaped Corinthian capital. Brass footrest at the concourse.
  for (const [w, y, h, c, m] of [
    [1.196, 0.089, 0.178, C.stone, M.block],
    [1.047, 0.215, 0.094, C.warm, M.lime],
    [0.951, 0.588, 0.698, C.iron, M.iron],
    [1.011, 0.921, 0.123, C.rail, M.iron],
    [0.969, 1.009, 0.074, C.brass, M.brass],
  ]) {
    B.box(0, y, 0, w, h, w, c, m)
  }
  turned(
    B,
    0,
    0,
    0,
    [
      [0.473, 1.041],
      [0.468, 1.102],
      [0.409, 1.193],
      [0.354, 1.229],
      [0.311, 1.333],
      [0.272, 5.153],
      [0.278, 5.26],
      [0.367, 5.48],
      [0.439, 5.558],
      [0.448, 5.673],
    ],
    C.iron,
    M.iron,
    14,
  )
  for (let [h, r] of [
    [1.173, 0.427],
    [1.338, 0.329],
    [5.201, 0.304],
    [5.504, 0.436],
  ])
    turned(
      B,
      0,
      h,
      0,
      [
        [r - 0.017, -0.067],
        [r, 0],
        [r - 0.007, 0.054],
      ],
      C.brass,
      M.brass,
      12,
    )
  B.box(0, 5.737, 0, 1.019, 0.214, 0.997, C.rail, M.iron)
  flash(B, 0, 5.862, 0, 1.027, 0.071, 1.011)
  B.box(0, 6.141, 0, 0.872, 0.514, 0.902, C.iron, M.iron)
  B.box(0, 6.393, 0, 0.992, 0.117, 1.002, C.rail, M.iron)
  turned(
    B,
    0,
    0,
    0,
    [
      [0.373, 6.437],
      [0.326, 6.698],
      [0.234, 6.846],
      [0.23, 10.118],
      [0.366, 10.512],
      [0.421, 10.675],
    ],
    C.iron,
    M.iron,
    12,
  )
  for (let [h, r] of [
    [6.562, 0.373],
    [6.779, 0.298],
    [10.034, 0.258],
    [10.479, 0.386],
  ])
    turned(
      B,
      0,
      h,
      0,
      [
        [r - 0.012, -0.054],
        [r, 0.05],
      ],
      C.brass,
      M.brass,
      12,
    )
  B.box(0, 10.689, 0, 0.937, 0.22, 0.937, C.rail, M.iron)
  B.box(0, 11.357, 0, 0.736, 1.22, 0.713, C.iron, M.iron)
  for (let i of [-1, 1]) B.box(0.361 * i, 11.38, 0, 0.088, 1.121, 0.773, C.rail, M.iron)
  B.box(0, 11.933, 0, 1.036, 0.203, 0.932, C.rail, M.iron)
}
// Fluted edges and enamel insets. Built once and repeated on closer
// piers only. The vertical return is a counterfoil to the sweeping arches.
function collars(B) {
  for (let i = 0; i < 12; i++) {
    const t = (PI * i) / 6
    const at = (r, y) => [r * Math.cos(t), y, r * Math.sin(t)]
    B.beam(at(0.309, 1.391), at(0.27, 5.129), 0.035, C.rail, M.iron)
    B.beam(at(0.236, 6.887), at(0.229, 9.929), 0.032, C.rail, M.iron)
  }
  for (let k = 0; k < 4; k++)
    pivot(B, 0, 0, 0, (k * PI) / 2, () => {
      for (let s of sides) {
        B.box(0.382 * s, 0.568, 0.482, 0.054, 0.575, 0.061, C.rail, M.iron)
        B.box(0, 0.57 + s * 0.234, 0.483, 0.746, 0.044, 0.05, C.mould, M.brass)
      }
      circle(B, 0, 0.565, 0.492, 0.179, 0.032, 0.056, C.brass, M.brass, 10)
      blade(B, [-0.133, 0.565, 0.513], [0.133, 0.565, 0.513], 0.054, 0.055, C.brass, M.brass)
      blade(B, [0, 0.43, 0.513], [0, 0.7, 0.513], 0.054, 0.053, C.brass, M.brass)
      jewel(B, 0, 0.565, 0.522, 0.072, 0.071, C.bright, M.brass, 6, 3)
    })
}
function bressummer(B) {
  // A pair of cusped spandrel brackets below the walking gallery.
  for (let k of sides) {
    for (const [r, o, c, d] of [
      [2.617, 2.031, C.iron, 0.201],
      [2.417, 1.832, C.brass, 0.059],
    ]) {
      arc(B, 0, 3.502, 0, r, o, d, 0.216, 0, k * 1.54, c, d < 0.1 ? M.brass : M.iron, 9)
    }
    for (let i = 0; i < 5; i++) {
      const x = k * (0.73 + 0.425 * i)
      const h = 3.5 + 2.015 * Math.sqrt(1 - Math.pow(x / 2.617, 2))
      B.box(x, (5.675 + h) * 0.5, 0, 0.067, 5.706 - h, 0.137, C.rail, M.iron)
    }
    B.beam([2.683 * k, 3.355, 0], [2.831 * k, 3.355, 0], 0.276, C.iron, M.iron)
    const x = k * 2.288
    circle(B, x, 5.169, 0, 0.244, 0.056, 0.184, C.copper, M.brass, 10)
  }
  B.box(0, 5.838, 0, 6, 0.405, 0.361, C.iron, M.iron)
  flash(B, 0, 5.633, 0, 6, 0.06, 0.409)
  B.box(0, 6.093, 0, 6, 0.156, 0.425, C.rail, M.iron)
}
function sprung(B) {
  arc(B, 0, 8.136, 0, 2.766, 2.171, 0.184, 0.276, -PI / 2, PI / 2, C.iron, M.iron, 14)
  arc(B, 0, 8.136, 0, 2.631, 2.039, 0.057, 0.166, -PI / 2, PI / 2, C.brass, M.brass, 14)
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.42,
      h = 8.136 + 2.161 * Math.sqrt(1 - (x * x) / (2.766 * 2.766))
    B.box(x, (10.69 + h) * 0.5, 0, 0.062, 10.69 - h, 0.152, C.rail, M.iron)
  }
  B.box(0, 10.841, 0, 6, 0.451, 0.383, C.iron, M.iron)
  flash(B, 0, 10.605, 0, 6, 0.066, 0.437)
  B.box(0, 11.628, 0, 6, 1.221, 0.144, C.tide, M.iron)
  for (let i = -3; i <= 3; i++) B.box(i * 0.832, 11.673, 0, 0.146, 1.237, 0.237, C.rail, M.iron)
  B.box(0, 12.363, 0, 6, 0.201, 0.452, C.iron, M.iron)
  flash(B, 0, 12.467, 0, 6, 0.046, 0.464)
}
export function arcade(stock, stone, frame, glass) {
  const line = [],
    mid = []
  for (const s of sides) {
    for (let j = -8; j <= 8; j++) {
      wingPier(stone, s * 26.67, j * 6)
      if (Math.abs(j) !== 8) {
        line.push([14.999 * s, 0, j * 6])
        stone.column(14.999 * s, 5.67, j * 6, 0.565, 11.34)
      }
      if (j === 8) continue
      const z = j * 6 + 3
      mid.push([s * 15, 0, z, s * PI * 0.5])
      const doors = Math.abs(z) === 39 || Math.abs(z) === 9
      const parts = [stone, frame, glass]
      for (const B of parts) B.origin(s * 26.67, 0, z, s * PI * 0.5)
      wingWindows(stone, frame, glass, !doors, false, s === 1)
      for (const B of parts) B.origin(0, 0, 0)
    }
  }
  pilaster(stock('shaft', { repeat: line, max: 254 }))
  collars(stock('collar', { repeat: line, max: 32, quick: 0, cast: false }))
  bressummer(stock('arch', { repeat: mid, max: 174 }))
  sprung(stock('frieze', { repeat: mid, max: 213 }))
}

function frontRose(B, G) {
  const y = 13.193
  // Massive perimeter ring, radiating lights and the central foil.
  for (let [r, h, w, d, c, m] of [
    [14.969, 12.779, 0.291, 0.65, C.iron, M.iron],
    [14.512, 12.304, 0.472, 0.456, C.rail, M.iron],
    [14.166, 11.963, 0.157, 0.602, C.brass, M.brass],
    [9.791, 8.221, 0.211, 0.306, C.iron, M.iron],
    [9.484, 7.98, 0.084, 0.177, C.copper, M.brass],
    [5.529, 5.113, 0.279, 0.527, C.iron, M.iron],
    [5.207, 4.84, 0.202, 0.357, C.brass, M.brass],
    [2.173, 2.069, 0.151, 0.403, C.rail, M.iron],
    [1.928, 1.85, 0.143, 0.434, C.brass, M.brass],
  ]) {
    arc(B, 0, y, 0, r, h, w, d, -PI * 0.5, PI * 0.5, c, m, 36)
  }
  // A ring of coloured lozenges with a central solder line. Pairs
  // of cames meet where two different radii share the same ray.
  const at = (t, r, h, z = 0) => [r * Math.sin(t), y + h * Math.cos(t), z]
  const n = 36
  for (let i = 0; i < n; i++) {
    const t = (i / n - 0.5) * PI,
      u = ((i + 1) / n - 0.5) * PI
    let p = (s, a, b, d) => at(s, a, b, d)
    for (const [r, h, rr, hh, c] of [
      [0, 0, 2.1, 2, C.sage],
      [2.1, 2, 5.33, 4.995, i % 2 ? C.warm : C.sky],
      [5.33, 4.995, 9.61, 8.05, C.pane],
      [9.61, 8.05, 14.59, 12.43, C.sky],
    ]) {
      G.quad(
        p(t, r, h),
        p(t, rr, hh),
        p(u, rr, hh),
        p(u, r, h),
        c,
        M.frosted,
        rr - r,
        (rr + hh) * 0.5 * (u - t),
      )
    }
    const t0 = i % 3 ? 2.074 : 1.51
    const p0 = p(t, t0, t0 * 0.961),
      p1 = p(t, 5.22, 4.947),
      p2 = p(t, 14.782, 12.511),
      thick = i % 3 === 0
    if (i % 2 === 0) B.beam(p0, p1, 0.092, C.rail, M.iron)
    B.beam(p1, p2, thick ? 0.211 : 0.079, C.iron, M.iron)
    if (thick) {
      for (let k of sides)
        B.beam(p(t, 5.522, 5.07, k * 0.117), p(t, 14.069, 11.901, k * 0.117), 0.056, C.brass, M.brass)
      const q = p(t + 0.042, 11.521, 9.673)
      const r = p(t + 0.222, 11.521, 9.673)
      const o = p(t + 0.132, 13.837, 11.681)
      const j = p(t + 0.132, 9.8, 8.273)
      for (const edge of [q, r]) {
        B.beam(edge, o, 0.056, C.sage, M.iron)
        B.beam(edge, j, 0.056, C.sage, M.iron)
      }
      B.beam(p(t, 5.43, 4.88), p(t + 0.132, 4.039, 3.767), 0.076, C.brass, M.brass)
      B.beam(p(t + 0.262, 5.43, 4.88), p(t + 0.132, 4.039, 3.767), 0.076, C.brass, M.brass)
    }
  }
  for (let j = -4; j <= 4; j++) B.box(j * 0.602, 26.402, 0.076, 0.074, 1.291, 0.131, C.rail, M.iron)
  G.quad(
    [-2.605, 25.75, 0],
    [2.605, 25.75, 0],
    [2.605, 27.123, 0],
    [-2.605, 27.123, 0],
    C.pane,
    M.pane,
    5.21,
    1.37,
  )
  G.quad([-2.605, 27.123, 0], [2.605, 27.123, 0], [0, 28.22, 0], [0, 28.22, 0], C.sky, M.pane, 5.21, 1.1)
  for (let k of sides) B.beam([0, 28.307, 0], [k * 2.891, 27.066, 0], 0.196, C.iron, M.iron)
}
function archway(B, F, G, x, isStreet) {
  for (const q of [B, F, G]) q.origin(x, 0, 0)
  const y = 4.636,
    r = 2.415,
    h = 2.07
  if (!isStreet) {
    B.box(0, 0.563, 0, 5.11, 1.126, 0.571, C.stone, M.block)
    B.block(0, 3.415, 0, 5.12, 6.83, 0.488)
    B.box(0, 1.14, 0, 5.187, 0.173, 0.708, C.marble, M.lime)
    plate(G, 0, 2.963, 0, 5.013, 3.53, C.pane, M.pane)
    F.box(0, 2.964, 0, 5.124, 0.101, 0.206, C.iron, M.iron)
    for (let i = -2; i <= 2; i++) F.box(i * 0.802, 2.945, 0, 0.116, 3.551, 0.204, C.rail, M.iron)
  } else {
    for (const s of sides) {
      F.box(2.308 * s, 2.301, 0, 0.151, 4.602, 0.31, C.iron, M.iron)
      flash(F, 2.298 * s, 0.892, 0, 0.238, 0.118, 0.377)
      flash(F, 2.298 * s, 4.392, 0, 0.238, 0.118, 0.377)
      F.box(2.195 * s, 2.31, 0.168, 0.031, 4.499, 0.052, C.lamp, M.bulb)
    }
  }
  fan(F, G, y, r, h, 0, C.iron)
  lintel(B, 0, y, 0, r, h, 7.548, 5.209, 0.559, C.brick, M.brick)
  for (const k of sides) {
    soffit(B, y, r + 0.068, h + 0.059, k * 0.264, 0.151, C.warm, M.lime)
    arc(F, 0, y, k * 0.123, r - 0.107, h - 0.064, 0.067, 0.208, -PI / 2, PI / 2, C.brass, M.brass, 16)
    for (const s of sides) {
      B.box(s * 2.547, 2.322, k * 0.269, 0.195, 4.633, 0.21, C.warm, M.lime)
      B.box(s * 2.562, 4.604, k * 0.287, 0.357, 0.229, 0.36, C.marble, M.lime)
    }
    B.box(0, 6.827, k * 0.293, 0.437, 0.477, 0.326, C.marble, M.lime)
  }
  B.box(0, 7.464, 0, 5.257, 0.438, 0.971, C.warm, M.lime)
  B.box(0, 7.763, 0, 5.628, 0.174, 0.764, C.stone, M.block)
  B.box(0, 7.89, 0, 5.537, 0.121, 0.881, C.warm, M.lime)
  plate(G, 0, 10.297, 0, 5.22, 4.825, C.pane, M.pane)
  for (let i = -2; i <= 2; i++) F.box(i * 0.86, 10.274, 0, 0.135, 4.811, 0.217, C.iron, M.iron)
  for (let h of [8.303, 9.54, 11.779, 12.531]) F.box(0, h, 0, 5.348, 0.114, 0.24, C.rail, M.iron)
  for (let q of [B, F, G]) q.origin(0, 0, 0)
}
function facade(B, F, G) {
  frontRose(F, G)
  for (let i = -2; i <= 2; i++) archway(B, F, G, i * 6, Math.abs(i) < 2)
  B.box(0, 12.94, 0, 30, 0.461, 0.864, C.iron, M.iron)
  flash(F, 0, 13.224, 0, 30, 0.153, 1.002)
  for (const z of sides) {
    F.box(0, 12.694, z * 0.433, 30, 0.117, 0.13, C.brass, M.brass)
    for (let x = -14; x <= 14; x += 0.84) F.box(x, 12.931, z * 0.45, 0.162, 0.354, 0.164, C.rail, M.iron)
  }
  for (let i = 0; i <= 5; i++) {
    const x = i * 6 - 15
    fence(B, x, 6.489, 0, 0.922, 12.978, 0.834, C.brick, M.brick)
    B.box(x, 0.741, 0, 1.193, 1.482, 1.213, C.stone, M.block)
    for (let h of [0.139, 1.523, 4.609, 7.427, 11.983, 12.684]) {
      B.box(x, h, 0, 1.276, 0.261, 1.327, C.warm, M.lime)
      B.box(x, h + 0.165, 0, 1.142, 0.084, 1.152, C.stone, M.block)
    }
    for (let s of sides) {
      for (let k of sides) {
        B.tube(x + k * 0.322, 1.615, s * 0.447, 0.147, 2.889, C.warm, M.lime, 8)
        F.box(x + k * 0.338, 10.228, s * 0.403, 0.153, 4.362, 0.167, C.iron, M.iron)
      }
      B.box(x, 8.065, s * 0.448, 1.035, 0.344, 0.571, C.warm, M.lime)
      F.box(x, 3.134, s * 0.637, 0.148, 0.118, 0.598, C.brass, M.brass)
      globeLamp(F, x, 3.399, s * 0.963, 0.201)
    }
  }
}
// Side gates for the hillside rail and the trading aisle leave the
// entire rolling-stock envelope clear. Level access from both ends.
function railGate(B, F, G, s, isTrain) {
  const x = isTrain ? -21.34 : 20.709
  const left = isTrain ? -26.27 : 15.46,
    right = isTrain ? -15.46 : 26.27
  const r = isTrain ? 2.773 : 2.619,
    y = 5.163,
    h = 2.509
  for (const q of [B, F, G]) q.origin(x, 0, s * 47.998)
  for (let k of sides) {
    const edge = (k === -1 ? left : right) - x,
      w = Math.abs(edge) - r
    const t = k * (r + w * 0.5)
    B.box(t, 2.642, 0, w, 5.284, 0.488, C.brick, M.brick)
    B.block(t, 2.642, 0, w, 5.284, 0.544)
    B.box(t, 0.667, 0, w, 1.334, 0.672, C.stone, M.block)
    B.box(t, 1.347, 0, w, 0.171, 0.786, C.warm, M.lime)
    B.box(t, 5.151, 0, w, 0.224, 0.766, C.marble, M.lime)
    B.box(k * (r + 0.114), 2.501, 0, 0.268, 5.011, 0.746, C.warm, M.lime)
    B.box(t, 6.848, 0, w, 3.321, 0.459, C.brick, M.brick)
  }
  lintel(B, 0, y, 0, r, h, 8.427, r * 2, 0.472, C.brick, M.brick)
  for (let k of sides) {
    soffit(B, y, r, h, k * 0.281, 0.186, C.warm, M.lime)
    F.box(k * (r - 0.104), 2.578, 0, 0.184, 5.156, 0.49, C.iron, M.iron)
  }
  fan(F, G, y, r, h, 0, C.rail, 10)
  const mid = (right + left) * 0.5 - x,
    w = right - left
  B.box(mid, 8.526, 0, w, 0.304, 0.869, C.warm, M.lime)
  for (let j = 0; j < 9; j++) {
    const a = left - x + (w * j) / 9,
      b = a + w / 9
    const top = (u) => 12.91 - 0.156 * (Math.abs(x + u) - 15)
    F.box(a, (top(a) + 8.518) * 0.5, 0, 0.153, top(a) - 8.518, 0.307, C.rail, M.iron)
    G.quad(
      [a, 8.526, 0],
      [b, 8.526, 0],
      [b, top(b), 0],
      [a, top(a), 0],
      C.pane,
      M.pane,
      w / 9,
      top(b) - 8.526,
    )
  }
  F.box(mid, 10.188, 0, w, 0.127, 0.218, C.brass, M.brass)
  for (const q of [B, F, G]) q.origin(0, 0, 0)
}
export function ends(stock, stone, frame, glass) {
  const rép = [
    [0, 0, 47.97],
    [0, 0, -47.97, PI],
  ]
  const pillars = stock('facing', { repeat: rép, max: 343 })
  const metal = stock('rose', { repeat: rép, max: 343 })
  const windows = stock('windows', { repeat: rép, glass: true, max: 343, cast: false })
  facade(pillars, metal, windows)
  for (const k of sides) {
    railGate(stone, frame, glass, k, true)
    railGate(stone, frame, glass, k, false)
  }
}
