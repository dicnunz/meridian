import { patch, turned, pipe, pathOf } from '../craft.js'
export const tau = Math.PI * 2,
  PI = Math.PI
export const M = Object.freeze({
  flat: 0,
  iron: 1,
  brass: 2,
  copper: 3,
  lime: 4,
  pane: 5,
  brick: 6,
  bulb: 7,
  block: 8,
  pave: 9,
  marble: 10,
  tread: 11,
  shingle: 12,
  wood: 13,
  concrete: 14,
  paint: 15,
  ceramic: 16,
  bone: 17,
  steel: 18,
  seat: 19,
  mesh: 20,
  tile: 21,
  rail: 22,
  stripe: 23,
  mosaic: 24,
  dial: 25,
  bar: 26,
  numeral: 27,
  indicator: 28,
  lamp: 29,
  paper: 30,
  lightbox: 31,
  sign: 32,
  dirt: 33,
  carpet: 34,
  awning: 35,
  velvet: 36,
  fruit: 37,
  leaf: 38,
  gold: 39,
  rubber: 40,
  tyre: 41,
  emissive: 42,
  disc: 43,
  speaker: 44,
  lace: 45,
  bottle: 46,
  frosted: 66,
  pond: 68,
  drink: 69,
})
export const C = Object.freeze({
  iron: 0x254043,
  night: 0x16282b,
  rail: 0x3e504b,
  sage: 0x5d796e,
  mint: 0x97a58d,
  tide: 0x286254,
  steel: 0x959386,
  mould: 0x786d53,
  brass: 0xd6a356,
  bright: 0xf1c274,
  copper: 0x976036,
  stone: 0x847965,
  warm: 0xd1bca2,
  light: 0xe7ddcc,
  cream: 0xf7e9cc,
  marble: 0xb9b098,
  rust: 0x99462c,
  red: 0x884131,
  orange: 0xec6327,
  brown: 0x532e24,
  brick: 0xaf684c,
  black: 0x131918,
  pool: 0x2c6869,
  pane: 0xa4ced0,
  sky: 0xd4efe7,
  maple: 0xa96537,
  oak: 0x815137,
  teak: 0x9d6132,
  lamp: 0xffd6a1,
  enamel: 0x114139,
  ivory: 0xfff8df,
})
// A curved section with a right-angled return. Samples share their
// corner normals, and a true bottom and top surface catch raking light.
export function arc(B, x, y, z, a, b, dr, d, start, end, col, mat, n = 18) {
  if (B.macro) n = Math.max(48, 3 * n)
  const at = (s, h, w) => [x + Math.sin(s) * (a + h), y + Math.cos(s) * (b + h), z + w]
  const length = 0.5 * (a + b) * (end - start)
  // Do not disturb the long ribs of the lantern or the lines of fine
  // brass that sit on them. The midpoint sagitta of a double span may
  // not exceed the radial thickness or two centimetres.
  const sag = Math.max(a, b) * (1 - Math.cos((end - start) / n))
  const profile = sag < Math.min(0.02, dr * 0.72) ? 'arc' : null
  for (const side of [-1, 1]) {
    patch(
      B,
      n,
      1,
      (u, v) => {
        let s = start + (end - start) * u,
          h = (v - 0.5) * dr
        return [at(s, h, side * d * 0.5), [0, 0, side], u * length, dr * v]
      },
      col,
      mat,
      profile,
    )
    patch(
      B,
      n,
      1,
      (u, v) => {
        let s = start + (end - start) * u
        return [
          at(s, side * dr * 0.5, d * (v - 0.5)),
          [side * b * Math.sin(s), side * a * Math.cos(s), 0],
          u * length,
          d * v,
        ]
      },
      col,
      mat,
      profile,
    )
  }
}
export function circle(B, x, y, z, r, h, d, col, mat, n = 24) {
  arc(B, x, y, z, r, r, h, d, 0, tau, col, mat, n)
}
export function disc(B, x, y, z, r, col, mat, n = 28) {
  if (B.macro) n = Math.max(52, 3 * n)
  for (let i = 0; i < n; i++) {
    const t = (i * tau) / n,
      s = ((i + 1) * tau) / n
    B.quad(
      [x, y, z],
      [x + r * Math.sin(s), y + r * Math.cos(s), z],
      [x + r * Math.sin(t), y + r * Math.cos(t), z],
      [x, y, z],
      col,
      mat,
      2 * r,
      2 * r,
    )
    remap(
      B,
      0.5,
      0.5,
      0.5 + 0.5 * Math.sin(s),
      0.5 - 0.5 * Math.cos(s),
      0.5 + 0.5 * Math.sin(t),
      0.5 - 0.5 * Math.cos(t),
      0.5,
      0.5,
    )
  }
}
// A depth member with a rectangular section in the elevation.
export function blade(B, a, b, depth, width, c, m) {
  const dx = b[0] - a[0],
    dy = b[1] - a[1]
  const l = Math.hypot(dx, dy),
    s = (0.5 * width) / (l || 1)
  const at = (p, h, w) => [p[0] + h * dy * s, p[1] - h * dx * s, p[2] + w * 0.5 * depth]
  for (const k of [-1, 1]) {
    B.quad(at(a, -k, k), at(b, -k, k), at(b, k, k), at(a, k, k), c, m, l, width)
    B.quad(at(b, k, k), at(a, k, k), at(a, k, -k), at(b, k, -k), c, m, l, depth)
  }
}
export function jewel(B, x, y, z, r, h, col, mat, n = 9, k = 4) {
  if (B.macro) {
    n = Math.max(18, n * 2)
    k *= 2
  }
  patch(
    B,
    n,
    k,
    (u, v) => {
      const t = u * tau,
        s = (v - 0.5) * PI,
        f = Math.cos(s)
      const dx = Math.sin(t) * f,
        dy = Math.sin(s),
        dz = Math.cos(t) * f
      return [[x + r * dx, y + h * dy, z + r * dz], [dx * h, dy * r, dz * h], u * tau * r, v * h * PI]
    },
    col,
    mat,
    'sphere',
  )
}
export function globeLamp(B, x, y, z, r = 0.22) {
  turned(
    B,
    x,
    y,
    z,
    [
      [0.62 * r, 0.81 * r],
      [0.48 * r, r],
      [0.235 * r, 1.17 * r],
      [0.18 * r, 1.42 * r],
    ],
    C.brass,
    M.brass,
    8,
  )
  jewel(B, x, y, z, r, r * 1.08, C.lamp, M.bulb, 9, 5)
  turned(
    B,
    x,
    y,
    z,
    [
      [0.02 * r, -1.21 * r],
      [0.24 * r, -1.08 * r],
      [0.34 * r, -r],
    ],
    C.copper,
    M.brass,
    7,
  )
}
export function spline(B, a, b, c, d, r, col, mat, n = 8, s = 5) {
  pipe(
    B,
    pathOf(n, (t) => {
      return [0, 1, 2].map(
        (k) =>
          a[k] * (1 - t) ** 3 + 3 * b[k] * t * (1 - t) ** 2 + 3 * c[k] * t * t * (1 - t) + d[k] * t ** 3,
      )
    }),
    r,
    col,
    mat,
    s,
  )
}
export function stud(B, x, y, z, r = 0.027) {
  jewel(B, x, y, z, r, r, C.brass, M.brass, 5, 2)
}
export function flash(B, x, y, z, w, h, d, colour = C.brass) {
  B.box(x, y, z, w, h, d, colour, M.brass)
}
export function plate(B, x, y, z, w, h, col, mat) {
  B.quad(
    [x - w / 2, y - h / 2, z],
    [x + w / 2, y - h / 2, z],
    [x + w / 2, y + h / 2, z],
    [x - w / 2, y + h / 2, z],
    col,
    mat,
    w,
    h,
  )
}
export function deck(B, x, y, z, w, d, col, mat) {
  B.quad(
    [x - w / 2, y, z + d / 2],
    [x + w / 2, y, z + d / 2],
    [x + w / 2, y, z - d / 2],
    [x - w / 2, y, z - d / 2],
    col,
    mat,
    w,
    d,
  )
}
export function fence(B, x, y, z, w, h, d, col, mat) {
  B.box(x, y, z, w, h, d, col, mat)
  B.block(x, y, z, w, h, d)
}

export function remap(B, ...uv) {
  const s = (B.uvEnd ?? B.st.length) - 8
  for (let i = 0; i < 8; i++) B.st[s + i] = uv[i]
}
