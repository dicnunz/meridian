import {
  W,
  H,
  D,
  hash,
  pipe,
  pathOf,
  patch,
  turned,
  jewel,
  disc,
  circle,
  mat,
  M,
  paints,
  fabric,
  timber,
  library,
  enamel,
  vines,
  both,
  ink,
  coal,
  ivory,
  cream,
  frost,
  linen,
  slate,
  umber,
  white,
  wood,
  light,
  gilt,
  pine,
  cherry,
  sage,
  ash,
} from './set.js'
const { PI, sin, cos, round, floor, min, max, sqrt } = Math,
  tau = PI * 2
export function canvas(B, x, y, z, w, h, j) {
  const s = hash(j, 6521, B.id)
  const gold = s > 0.55 ? gilt : umber
  B.box(x, y, z, w, h, 0.041, gold, mat.oak)
  B.frame(x, y, z + 0.033, w, h, 0.049, 0.039, gold, M.brass)
  B.box(x, y, z + 0.027, w - 0.078, h - 0.076, 0.022, linen, M.lime)
  w -= 0.171
  h -= 0.172
  z += 0.044
  if (s < 0.22) {
    B.box(x, y, z, w, h, 0.01, B.wall, mat.cloth)
    for (let i = 0; i < 13; i++) {
      const u = x + (hash(i, j, 171) - 0.5) * w * 0.749,
        v = y + (hash(i, j, 73) - 0.5) * h * 0.712
      const r = (0.031 + 0.123 * hash(i, j, 63)) * min(w, h),
        a = i * 2.415
      const p = (t) => [u + cos(t + a) * r, v + sin(t + a) * r, z + 0.007 + i * 0.001]
      B.quad(
        p(0),
        p(PI / 2),
        p(PI),
        p(PI * 1.5),
        i === 8 ? gilt : library[(i + j) % library.length],
        mat.cloth,
      )
    }
    return
  }
  const warm = s > 0.643
  const pt = (u, v, t) => [x + w * (u - 0.5), y + h * (v - 0.5), z + t]
  const type = floor(hash(j, 526, B.id) * 5)
  if (type === 0) {
    // Tinted woodcut of the pear orchards.
    B.box(x, y, z, w, h, 0.01, 0x3f5e60, M.lime)
    for (let k = 0; k < 4; k++) {
      const u = 0.26 + k * 0.168,
        v = 0.305 + k * 0.159
      const xy = (r, a, f) => pt(u + cos(a) * r * (k % 2 ? -0.94 : 0.92), v + sin(a) * r, 0.009 + f)
      B.beam(pt(0.421, 0.076, 0.011), pt(u, v, 0.012), 0.013, cream, M.flat)
      for (let i = 0; i < 8; i++) {
        const a = i * PI * 0.25
        B.quad(
          xy(0.0, a, 0.004),
          xy(0.117, a - 0.339, 0.004),
          xy(0.151, a, 0.004),
          xy(0.117, a + 0.339, 0.004),
          k === 1 ? 0xd89435 : ivory,
          M.paint,
        )
      }
      disc(B, ...pt(u, v, 0.018), min(w, h) * 0.049, 0xb84225, M.paint, 9)
    }
    return
  }
  if (type === 1) {
    B.box(x, y, z, w, h, 0.01, 0xe1c291, M.lime)
    const hue = B.pick(fabric, j)
    const coords = (u, v, d) => pt(u, v, 0.011 + d)
    for (let i = 0; i < 9; i++) {
      const left = 0.059 + 0.082 * i,
        v = 0.111 + (0.271 + hash(i, j, 542) * 0.515)
      const r = 0.104 + 0.025 * cos(i * 7.61)
      const c = i % 3 === 0 ? hue : i % 3 === 1 ? gilt : cherry
      const lay = 0.0016 * i
      B.quad(
        coords(left, 0.064, lay),
        coords(left + r, 0.064, lay),
        coords(left + r, v, lay),
        coords(left, v, lay),
        c,
        M.paint,
      )
      disc(B, ...coords(left + r * 0.5, v, lay + 0.0005), r * w * 0.43, c, M.paint, 16)
      for (let j = 0; j < 3; j++)
        B.box(
          ...coords(left + 0.054, v - 0.079 - 0.064 * j, lay + 0.001),
          0.031 * w,
          0.044 * h,
          0.0004,
          ink,
          M.paint,
        )
    }
    return
  }
  if (type === 2) {
    B.box(x, y, z, w, h, 0.01, linen, M.lime)
    disc(B, ...pt(0.524, 0.487, 0.014), min(w, h) * 0.398, B.pick(enamel, j * 4), M.paint, 25)
    disc(B, ...pt(0.512, 0.531, 0.018), min(w, h) * 0.309, 0xd37837, M.paint, 24)
    disc(B, ...pt(0.481, 0.533, 0.021), min(w, h) * 0.227, 0xe6b557, M.paint, 23)
    for (let i = 0; i < 6; i++) {
      const d = 0.146 + 0.188 * sin(i * 0.411),
        s = 0.022 + 0.021 * cos(i)
      const c = i % 2 ? 0x223853 : 0x496b78
      B.quad(
        pt(0.063, d, 0.026),
        pt(0.927, d - 0.065, 0.026),
        pt(0.927, d + s - 0.065, 0.026),
        pt(0.063, d + s, 0.026),
        c,
        M.paint,
      )
    }
    return
  }
  B.box(x, y, z, w, h, 0.012, warm ? 0xeaa657 : 0xa2c1c6, M.lime)
  disc(B, ...pt(0.284 + 0.25 * s, 0.753, 0.009), min(w, h) * 0.121, 0xfcf3ce, mat.picture, 19)
  for (let k = 0; k < 5; k++) {
    let tint = [0xb38369, 0x977064, 0x5a6669, 0x324e49, 0x263338][k]
    if (!warm) tint = [0x687c7d, 0x566a71, 0x415764, 0x524337, 0x253e3d][k]
    const height = (i) =>
      0.238 +
      0.071 * (4 - k) +
      0.104 * cos(i * 0.361 + k * 3.35) +
      0.165 * hash(floor(i * 0.43), j, 231 + k)
    const t = 0.012 + 0.002 * k
    for (let i = 0; i < 24; i++)
      B.quad(
        pt(i / 24, 0, t),
        pt((i + 1) / 24, 0, t),
        pt((i + 1) / 24, height(i + 1), t),
        pt(i / 24, height(i), t),
        tint,
        mat.cloth,
      )
  }
  B.quad(
    pt(0, 0.102, 0.024),
    pt(1, 0.087, 0.024),
    pt(1, 0.237, 0.024),
    pt(0, 0.208, 0.024),
    warm ? 0x9a8377 : 0x619298,
    M.lime,
  )
  for (let i = 0; i < 6; i++) {
    const u = 0.082 + 0.831 * hash(i, j, 17)
    const place = (v, t) => pt(u + v, t, 0.027 + 0.0008 * i)
    B.quad(
      place(-0.046, 0.082),
      place(0.042, 0.073),
      place(0, 0.399 + hash(i, j, 19) * 0.177),
      place(0, 0.399 + hash(i, j, 19) * 0.177),
      0x202729,
      M.lime,
    )
  }
}
export function door(B, x, z, c = umber) {
  B.box(x, 1.196, z, 1.03, 2.389, 0.056, c, mat.oak)
  B.frame(x, 1.173, z + 0.057, 1.149, 2.446, 0.091, 0.071, c, mat.oak)
  for (let u of [-0.228, 0.228])
    for (let y of [0.558, 1.658]) {
      B.frame(x + u, y, z + 0.043, 0.376, y < 1 ? 0.768 : 1.184, 0.033, 0.031, wood, mat.oak)
      B.box(x + u, y, z + 0.047, 0.253, y < 1 ? 0.648 : 1.071, 0.04, c, mat.oak)
    }
  jewel(B, x + 0.399, 1.021, z + 0.109, 0.048, 0.05, gilt, M.brass, 9, 5)
}
export function portal(B, x, y, z, w, h, blinds) {
  B.box(x, y, z, w, h, 0.07, slate, M.iron)
  B.frame(x, y, z + 0.045, w, h, 0.094, 0.063, ivory, M.paint)
  const u = w - 0.13,
    v = h - 0.13
  B.box(x, y, z + 0.033, u, v, 0.052, blinds ? 0xbbd5d7 : 0x8fb5c8, mat.picture)
  for (let t of [-1, 1]) B.box(x + t * w * 0.189, y, z + 0.084, 0.04, h, 0.058, cream, M.paint)
  B.box(x, y + v * 0.172, z + 0.081, w, 0.061, 0.052, cream, M.paint)
  if (blinds) {
    for (let j = 0; j < 10; j++)
      B.box(x, y + 0.5 * v - 0.079 - j * 0.111, z + 0.128, u + 0.068, 0.068, 0.038, 0xe9dfc5, M.paint)
  }
}
export function pendant(B, x, y, z, r, style = 0) {
  const length = H - 0.043 - y
  B.tube(x, y, z, 0.009, length, coal, M.iron, 6)
  B.tube(x, H - 0.107, z, 0.104, 0.068, B.trim, M.iron, 12)
  B.tube(x, y + r * 0.102, z, 0.058, r * 0.58, gilt, M.brass, 10)
  if (style === 0) {
    jewel(B, x, y, z, r, r * 0.941, light, mat.lit, 16, 7)
    for (let s of [1, -1]) B.tube(x, y + s * 0.09 * r, z, r * 1.024, 0.014, gilt, M.brass, 16)
  } else {
    const col = style === 1 ? B.pick(enamel, 988) : light,
      m = style === 1 ? M.paint : mat.lit
    turned(
      B,
      x,
      y,
      z,
      [
        [r, -0.5 * r],
        [r * 1.012, -0.421 * r],
        [r * 0.68, 0.504 * r],
        [r * 0.55, 0.596 * r],
        [r * 0.26, 0.713 * r],
      ],
      col,
      m,
      23,
    )
    B.tube(x, y - 0.514 * r, z, r * 1.022, 0.023, gilt, M.brass, 22)
    B.tube(x, y - 0.537 * r, z, 0.956 * r, 0.024, 0xffe2ba, mat.lit, 23)
    jewel(B, x, y - r * 0.469, z, 0.21 * r, r * 0.245, white, mat.lit, 9, 5)
  }
  B.lamp(x, y - r * 0.59, z, style === 0 ? 1.138 : 0.927, style === 2 ? 0xffe5bb : 0xffdbab, r * 1.24)
}
export function floorLamp(B, x, y, z, shade, desk = false) {
  const h = desk ? 0.386 : 1.217,
    r = desk ? 0.179 : 0.266
  B.tube(x, y, z, r * 0.791, 0.036, B.trim, M.brass, 17, r * 0.607)
  B.tube(x, y + 0.022, z, 0.023, h, gilt, M.brass, 11)
  B.tube(x, y + h * 0.616, z, 0.037, h * 0.16, B.trim, M.paint, 9)
  B.tube(x, y + h - 0.111, z, r, r * 1.083, shade, mat.lit, 22, r * 0.71)
  B.tube(x, y + h - 0.111, z, r * 1.013, 0.03, gilt, M.brass, 22)
  B.tube(x, y + h + r * 1.087 - 0.126, z, r * 0.716, 0.021, gilt, M.brass, 18)
  B.lamp(x, y + h - 0.076, z, desk ? 0.599 : 0.817, 0xffcc85, r * 1.25)
}
export function objectPot(B, x, y, z, h, c, k = 0) {
  const profile =
    k === 0
      ? [
          [0.23, 0],
          [0.274, 0.12],
          [0.392, 0.43],
          [0.282, 0.695],
          [0.148, 0.81],
          [0.148, 0.936],
          [0.233, 0.985],
          [0.197, 1],
          [0.113, 0.941],
        ]
      : k === 1
        ? [
            [0.22, 0],
            [0.247, 0.09],
            [0.241, 0.157],
            [0.246, 0.563],
            [0.214, 0.664],
            [0.113, 0.732],
            [0.103, 0.942],
            [0.128, 0.969],
            [0.116, 1],
          ]
        : [
            [0.297, 0],
            [0.321, 0.115],
            [0.313, 0.48],
            [0.216, 0.61],
            [0.065, 0.67],
            [0.054, 0.812],
            [0.256, 0.898],
            [0.171, 1],
          ]
  turned(
    B,
    x,
    y,
    z,
    profile.map(([w, v]) => [w * h, v * h]),
    c,
    M.ceramic,
    12,
  )
  B.tube(x, y + h * 0.963, z, h * 0.102, h * 0.03, ink, M.flat, 9)
}
export function plant(B, x, y, z, h, j = 0) {
  const p = hash(j, 319, B.id),
    tall = p < 0.67
  const r = h * (tall ? 0.116 : 0.168),
    c = j % 2 ? cherry : B.pick(enamel, j * 48)
  B.tube(x, y, z, r * 0.736, h * 0.237, c, mat.stone, 18, r)
  B.tube(x, y + h * 0.218, z, r * 1.035, h * 0.032, gilt, M.brass, 16)
  B.tube(x, y + h * 0.247, z, r * 0.978, h * 0.011, 0x281e14, M.flat, 16)
  const n = tall ? 19 : 14
  for (let i = 0; i < n; i++) {
    const r = i / n,
      a = 2.398 * i + p
    const dx = sin(a),
      dz = cos(a)
    const stem = (0.288 + r * 0.33) * h
    const w = (0.046 + 0.043 * hash(i, j, 12)) * h,
      l = (0.148 + 0.163 * hash(i, j, 324)) * h
    const b = (0.32 + 0.451 * hash(i, j, 174)) * h
    B.beam(
      [x, y + 0.184 * h, z],
      [x + l * 0.184 * dx, y + stem, z + l * 0.184 * dz],
      0.007 * h,
      0x38521e,
      M.iron,
    )
    const pt = (f, s) => {
      const side = w * sin(PI * f) * s
      const d = l * (0.184 + f)
      return [
        x + dx * d + dz * side,
        y + stem + b * (sin(f * 1.332) * 0.476 - 0.25 * f * f) - 0.023 * h * Math.abs(s),
        z + dz * d - dx * side,
      ]
    }
    for (let k = 0; k < 4; k++)
      for (let s of both)
        B.quad(
          pt(k * 0.25, 0),
          pt(k * 0.25, s),
          pt((k + 1) * 0.25, s),
          pt((k + 1) * 0.25, 0),
          vines[(i + j) % 7],
          M.flat,
        )
  }
}
export function books(B, start, end, y, z, j, h = 0.321) {
  let x = start
  for (let i = 0; i < 82; i++) {
    const a = hash(i, j, B.id)
    const c = library[floor(hash(i, j, 9) * library.length)]
    const w = 0.026 + 0.057 * hash(i, j, 893)
    if (x + w > end) break
    const v = h * (0.679 + 0.32 * a)
    B.box(x + w * 0.5, y + v * 0.5, z, w - 0.003, v, 0.141 + 0.108 * a, c, mat.spine)
    if (i % 3 === 0)
      B.box(x + w * 0.5, y + v * 0.727, z + 0.077 + 0.054 * a, w - 0.011, 0.02, 0.005, gilt, M.brass)
    x += w
  }
}
