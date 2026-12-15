// The palms on platform four are copies of an individual crown. All
// three distances use the same spiral of fronds and old leaf bases.
// The last metre of every leaf curves below the continuation of its
// rib. Alternate pinnae catch direct light at slightly different angles.
import { hash } from '../../land.js'
import { turned, pipe } from '../../craft.js'
import { tau } from '../axis.js'
const { sin, cos, max, min, sqrt, PI } = Math
const arc = 2.39996322972865
const bark = 1,
  blade = 2,
  rib = 3,
  fruit = 4
function trunk(b, k) {
  const parts = k === 2 ? 19 : k ? 11 : 8
  turned(
    b,
    0,
    0,
    0,
    [
      [0.412, -0.18],
      [0.39, 0.126],
      [0.301, 0.51],
      [0.262, 1.25],
      [0.245, 6.4],
      [0.256, 9.635],
      [0.375, 10.76],
      [0.411, 11.338],
      [0.19, 11.83],
      [0.071, 12.43],
    ],
    0x866953,
    bark,
    parts,
  )
  if (k === 0) return
  // Old boots sit in a phyllotactic spiral. The lower cut faces are
  // almost flush with the old bark and become longer up the stem.
  let n = k === 2 ? 432 : 114
  for (let i = 0; i < n; i++) {
    let s = (i + 0.47) / n,
      y = k === 2 ? 0.398 + 11 * s : 8.498 + s * 2.943
    let l = max(0, min(1, (y - 8.483) / 2.46))
    let r = 0.264 + 0.121 * l + 0.067 * max(0, 1 - y / 1.41)
    let a = i * arc + 2.87
    let col = i % 5 === 0 ? 0xb29a75 : i % 3 ? 0x947f64 : 0x896a4d
    let lean = 0.021 + l * 0.107 + hash(i, 811) * 0.029
    const at = (v, t, h) => [(r + t) * sin(a + v), y + h, (r + t) * cos(a + v)]
    let h = 0.223 + l * 0.193
    const A = at(0.0, -0.026, -h * 0.67),
      L = at(-0.398, 0.019, -0.039),
      R = at(0.398, 0.019, -0.035)
    let B = at(0.015, lean, 0.014 + h * 0.46),
      D = at(0.024, -0.029, h * 0.713)
    b.quad(A, L, B, R, col, bark, 0.253, 0.268, 0.911 + 0.142 * hash(i, 401))
    b.quad(L, D, R, B, 0x73573d, bark, 0.24, 0.17, 0.851 + 0.175 * hash(i, 145))
  }
  // Hanging spadices. Individual dates are drawn only from nearby.
  if (k < 2) return
  for (let j = 0; j < 5; j++) {
    const a = j * arc + 1.3
    const sn = sin(a),
      cs = cos(a)
    const point = (r, y, w = 0) => [sn * r + cs * w, y, cs * r - sn * w]
    const y = 11.85 + 0.25 * hash(j, 302)
    pipe(
      b,
      [point(0.27, y), point(0.64, y + 0.221), point(0.84, y + 0.107), point(0.988, y - 0.21)],
      0.045,
      0xc38b39,
      rib,
      5,
    )
    for (let i = 0; i < 13; i++) {
      const t = hash(i, j, 34),
        w = (hash(i, j, 835) - 0.5) * 0.587
      const d = 0.893 + 0.352 * t
      let g = y - 0.319 - 0.5 * hash(i, j, 589)
      const to = point(d, g, w)
      b.beam(point(0.985, y - 0.19), to, 0.023, 0xb4752c, rib)
      for (let u = 0; u < 7; u++) {
        const t = u / 7
        const q = point(
          d * t + 0.98 * (1 - t) + 0.043 * cos(u * arc),
          g * t + (y - 0.217) * (1 - t),
          w * t + 0.047 * sin(u * arc),
        )
        const f = [q[0] + 0.032 * cs, q[1] + 0.037, q[2] - 0.032 * sn]
        const e = [q[0] - 0.032 * cs, q[1] + 0.019, q[2] + 0.032 * sn]
        const tip = [q[0], q[1] - 0.071, q[2]]
        const h = [q[0] + 0.018 * sn, q[1] + 0.065, q[2] + 0.018 * cs]
        b.quad(e, h, f, tip, u % 3 === 1 ? 0xab5523 : 0xe28a29, fruit)
      }
    }
  }
}

export function datePalm(b, k) {
  trunk(b, k)
  const size = k === 2 ? 42 : k ? 38 : 29
  for (let j = 0; j < size; j++) {
    let i = k === 2 ? j : Math.round((j * 41) / (size - 1))
    let a = arc * i
    let old = i < 6
    let q = (i + 0.2) / 42
    let sn = sin(a),
      cs = cos(a)
    let base = 11.07 + 1.362 * q
    let reach = (1.31 + 2.658 * sin(0.378 + 2.964 * q)) * (0.884 + 0.193 * hash(i, 38))
    let gain = 1.853 + 2.742 * q + 0.713 * hash(i, 632)
    let fall = 4.389 - 2.98 * q + 0.713 * hash(i, 944)
    let sw = 0.53 * (hash(i, 535) - 0.5)
    let sag = 0.48 + 0.446 * hash(i, 219)
    const point = (t, x = 0, bow = 0) => {
      const length = 0.118 + t * reach,
        u = x + t * t * sw
      const y = base + t * gain - t * t * fall - bow
      return [length * sn + u * cs, y, length * cs - u * sn]
    }
    const col = old
      ? i % 3 === 2
        ? 0x847640
        : 0x827638
      : i > 31
        ? i % 2
          ? 0x82903c
          : 0x92983c
        : i % 3 === 0
          ? 0x69782a
          : i % 5
            ? 0x537633
            : 0x405f35
    const n = k === 2 ? 14 : k ? 6 : 4
    if (k === 2) {
      const stem = 0xab9948
      for (let j = 0; j < n; j++) {
        const t = j / n,
          d = (j + 1) / n,
          w = 0.082 * (1 - t) + 0.008
        b.quad(point(t, -w), point(t, w), point(d, w * 0.92), point(d, -w * 0.92), stem, rib)
        b.quad(
          point(t, 0.004, -w),
          point(t, 0.005, w),
          point(d, 0.005, w * 0.92),
          point(d, 0.004, -w * 0.92),
          stem,
          rib,
        )
      }
    }
    if (k === 2) {
      // The leaflet twists and droops away from a pale yellow rib.
      const cuts = old ? 19 : 31
      for (let sign of [-1, 1])
        for (let j = 0; j < cuts; j++) {
          let t = 0.124 + (0.848 * (j + (sign > 0 ? 0.5 : 0))) / cuts
          let w = (0.073 + 0.615 * sqrt(max(0, sin(t * PI)))) * (0.826 + 0.258 * hash(i, j, 515))
          let sway = sag * (0.82 + 0.36 * hash(i, j, 317))
          let u = 0.0132 + 0.0045 * hash(i, j, 461)
          let flex = (hash(i, j, 186) - 0.5) * 0.09
          const x = (v, g) =>
            point(
              t + v * 0.063 + v * v * 0.079 + g * u * (1 - v * 0.821),
              sign * (0.019 + v * w),
              w * (v * v * sway - v * 0.261) + v * flex + 0.029 * g,
            )
          let gain = 0.718 + 0.331 * hash(i, j, 862)
          b.quad(x(0, -1), x(0, 1), x(0.503, 1), x(0.503, -1), col, blade, 1, 0.5, gain)
          b.quad(x(0.503, -1), x(0.503, 1), x(1, 1), x(1, -1), col, blade, 1, 1, gain * 1.123)
        }
    } else {
      const cuts = k ? 9 : 4
      for (let j = 0; j < cuts; j++) {
        const t = j / cuts,
          d = (j + 1) / cuts
        for (let sign of [-1, 1]) {
          const w = (v) => 0.019 + 0.593 * sqrt(max(0, sin(v * PI)))
          const v = (t, fx = 1) => point(t + 0.131 * fx, sign * w(t) * fx, w(t) * (0.509 * sag) * fx * fx)
          if (k === 1) {
            b.quad(point(t), point(d), v(d, 0.409), v(t, 0.409), col, blade, 1, 0.5, 0.872)
            b.quad(v(t, 0.409), v(d, 0.409), v(d - 0.011), v(t + 0.017), col, blade, 1, 1, 1.041)
          } else b.quad(point(t), point(d), v(d), v(t), col, blade, 1, 1, 0.943)
        }
      }
    }
  }
}
