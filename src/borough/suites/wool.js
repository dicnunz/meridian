import {
  M,
  L,
  either,
  PI,
  tau,
  hypot,
  abs,
  max,
  min,
  sin,
  cos,
  sqrt,
  pow,
  hash,
  patch,
  pipe,
  bevel,
  roundPath,
  sampled,
  pivot,
  pathOf,
  tint,
  brass,
  gold,
  cream,
  ink,
  cloth,
  rose,
  ivory,
  teal,
} from './craft.js'

// A short gusset at the seam, cotton fill gathered into the corners,
// and a shallow crease extending inward from the four corners. Start
// with a vertical cushion. A positive tilt lays its face on the floor.
export function cushion(B, x, y, z, w, h, d, c, m = L.linen, options = {}) {
  const { tilt = -0.14, roll = 0.0, flange = 0.007, seed = 14 } = options
  const a = cos(tilt),
    b = sin(tilt),
    sa = sin(roll),
    ca = cos(roll)
  const spin = (u, v, p) => [
    x + u * ca - (a * v - b * p) * sa,
    y + u * sa + (a * v - b * p) * ca,
    z + b * v + a * p,
  ]
  const core = (s, t, f) => {
    const u = sin(1.527 * s),
      v = sin(1.527 * t)
    const A = abs(u),
      D = abs(v),
      fade = (1 - u * u) * (1 - v * v)
    const fold = sin(u * 18.09 - v * 6.71 + seed) + 0.58 * sin(26.81 * v + seed * 0.31 - u * 7.61)
    const tuft = 0.045 * fold * (pow(D, 6) + pow(A, 5))
    const pinch = 0.03 * cos(5.7 * u + seed * 0.19) * D + 0.028 * sin(7.8 * v + seed) * A
    const fill = pow(max(0.0001, fade), 0.441)
    const seam = 0.018 + fill * (0.982 + tuft * 1.61 + pinch - 0.11 * sin(9.21 * (A - D)) * D * A)
    const r = u * (1 - 0.083 * pow(D, 8) + 0.008 * sin(seed + 9 * v))
    const q = v * (1 - 0.057 * pow(A, 6) + 0.012 * cos(6 * u + seed))
    return spin(
      0.5 * w * r,
      0.5 * h * q,
      0.5 *
        d *
        (f * seam - 0.091 * v * v + 0.163 * u * v - 0.047 * v - 0.089 * A + 0.064 * fold * pow(A, 4)),
    )
  }
  const n = w > 0.7 ? 19 : 15,
    k = 15
  for (let s of either) {
    sampled(B, n, k, (u, v) => core((u * 2 - 1) * s, 2 * v - 1, s), c, m, w, h)
  }
  const around = (u, v) => {
    const f = Math.max(0, Math.min(4 - 1e-8, u * 4)),
      i = Math.floor(f),
      a = 2 * (f - i) - 1
    return i === 0 ? core(-1, a, v) : i === 1 ? core(a, 1, v) : i === 2 ? core(1, -a, v) : core(-a, -1, v)
  }
  // Finish the two layers with a cord and a fine thread in a second dye.
  sampled(B, n * 4, 1, (u, v) => around(u, 1 - 2 * v), tint(c, 0.89), m, 2 * (w + h), 0.016)
  const edge = pathOf(n * 4, (t) => around(t, 0))
  pipe(B, edge, flange, tint(c, 0.91), m, 6)
  if (flange > 0.009)
    pipe(
      B,
      pathOf(n * 4, (t) => around(t, 1.024)),
      0.0032,
      tint(c, 1.211),
      L.linen,
      5,
    )
}
export function seatPad(B, x, y, z, w, h, d, r, c, m = L.leather, f = 0.011) {
  bevel(B, x, y, z, w, h, d, r, c, m, { plump: f, wave: 0.0015 })
  for (let a of either) {
    const q = roundPath(w - 0.021, d - 0.021, r * 0.804, 5)
    pipe(
      B,
      q.map(([u, v]) => [x + u, y + a * (h * 0.5 - r * 0.526), z + v]),
      0.0049,
      tint(c, 0.862),
      m,
      6,
    )
  }
}
export function fringe(B, x, y, z, w, d, m = L.linen, c = ivory) {
  const n = Math.floor(d / 0.0191)
  for (let j = 0; j < n; j++) {
    const t = hash(j, 471),
      h = hash(j, 82),
      v = z + d * ((j + 0.5) / n - 0.5)
    for (let side of either) {
      const end = x + (w * 0.5 + 0.046 + 0.023 * t) * side
      let a = x + (w * 0.5 - 0.017) * side
      B.beam([a, y, v], [end, y - 0.0065, v + 0.007 * (h - 0.5)], 0.0075, tint(c, 0.898 + 0.161 * t), m)
    }
  }
}
export function spread(B, x, y, z, w, d, c, m = L.carpet) {
  // Rolled bound edge follows the cloth down to the pad.
  B.box(x, y + 0.007, z, w, 0.014, d, c, L.chenille)
  B.quad(
    [x - w * 0.5, y + 0.01465, z + d * 0.5],
    [x + w * 0.5, y + 0.01465, z + d * 0.5],
    [x + w * 0.5, y + 0.01465, z - d * 0.5],
    [x - w * 0.5, y + 0.01465, z - d * 0.5],
    c,
    m,
  )
  const hem = roundPath(w - 0.008, d - 0.008, 0.018).map(([u, v]) => [u + x, y + 0.014, z + v])
  pipe(B, hem, 0.008, tint(c, 0.822), L.velvet)
  fringe(B, x, y + 0.008, z, w, d)
}
// A throw on the arm of the settee, following the rolled arm and
// pooling at the foot. At both ends the border is folded back once.
export function woolThrow(B, x, y, z, col, m = L.plaid) {
  const crease = (u, v) => {
    const t = u,
      w = 2 * v - 1
    const pat =
      0.027 * cos(15.8 * w + u) + 0.015 * sin(21.38 * w - 2 * u) + 0.009 * cos(29.81 * w + 1.97 * u)
    let a,
      b,
      n = 0.0
    if (t < 0.28) {
      const q = t / 0.28
      a = -0.28 + 0.174 * q
      b = -0.226 + 0.191 * q * q - 0.046 * cos(q * PI)
      n = -q
    } else if (t < 0.62) {
      const q = (t - 0.28) / 0.34
      a = -0.106 + 0.307 * q
      b = 0.011 + 0.031 * sin(PI * q)
      n = 2 * q - 1
    } else {
      const q = (t - 0.62) / 0.38
      a = 0.201 + 0.106 * q + 0.026 * sin(q * 2 * PI)
      b = 0.011 - 0.641 * q * (1 - 0.117 * w)
      n = 1
    }
    const lift = 1 - min(1, abs(n))
    return [
      x + a + pat * n,
      y + b + lift * pat + 0.024,
      z + 0.364 * w + 0.049 * sin(u * 5.57 + w) + 0.023 * sin(w * 5.071) * u * u,
    ]
  }
  sampled(B, 34, 27, (u, v) => crease(u, 1 - v), col, m, 1.247, 0.714)
  for (let a of [0, 1])
    pipe(
      B,
      pathOf(32, (t) => crease(t, a)),
      0.0045,
      tint(col, 0.754),
      L.linen,
      6,
    )
  for (let a of [0, 1]) {
    const edge = pathOf(36, (t) => crease(a, t))
    pipe(B, edge, 0.007, tint(col, 1.221), L.linen, 6)
    if (a)
      for (let i = 1; i < 36; i++) {
        const [u, v, w] = edge[i],
          length = 0.037 + 0.035 * hash(i, 372)
        pipe(
          B,
          [edge[i], [u + 0.008, v - length * 0.67, w - 0.006], [u + 0.004, v - length, w - 0.002]],
          0.0035,
          ivory,
          L.linen,
          5,
        )
      }
  }
}
