import { domed, keel, rotunda, zephyr } from './salt.js'
import { streets, types } from './lots.js'
import { roofs } from './roofs.js'
import { store } from './storefront.js'
import { pale, stone, slate, sand, iron, gilt, oiled, cream, red } from './joiner.js'
const { PI, cos, sin, round } = Math
const white = 0xffffff
function balcony(f, x, y, z, w, frame) {
  const old = f.pivot(x, y, z)
  const d = 0.961
  f.box(0, -0.053, d * 0.5, w, 0.198, d, pale, 17)
  f.box(0, -0.174, d * 0.5, w + 0.121, 0.07, d + 0.141, stone, 17)
  f.box(0, 1.09, d, w, 0.062, 0.066, iron, 1)
  f.box(0, 0.212, d, w, 0.056, 0.058, iron, 1)
  const span = f.near ? 0.194 : 0.43,
    n = round(w / span)
  for (let i = 0; i <= n; i++) f.box((i / n - 0.5) * w, 0.653, d, 0.032, 0.89, 0.038, iron, 1)
  for (const k of [-1, 1]) {
    f.box(w * k * 0.5, 1.09, d * 0.5, 0.063, 0.063, d, iron, 1)
    f.box(w * k * 0.5, 0.205, d * 0.5, 0.068, 0.064, d, iron, 1)
    f.box(w * k * 0.5, 0.574, d, 0.072, 1.129, 0.074, iron, 1)
    for (let i = 1; i < 5; i++) f.box(w * k * 0.5, 0.649, (d * i) / 5, 0.038, 0.881, 0.038, iron, 1)
    f.beam([k * w * 0.321, -0.756, 0.0], [k * w * 0.321, -0.176, 0.911], 0.145, stone, 17)
    if (f.near) {
      f.box(w * k * 0.5, 1.166, d, 0.089, 0.095, 0.094, gilt, 1)
      for (let i = 0; i < round(w / 0.927); i++) {
        const count = round(w / 0.927),
          u = ((i + 0.5) / count - 0.5) * w
        f.beam([u, 0.61, d + 0.023], [u + (w / count) * 0.448 * k, 1.076, d + 0.023], 0.026, iron, 1)
        f.beam([u, 0.61, d + 0.023], [u + (w / count) * 0.448 * k, 0.216, d + 0.023], 0.026, iron, 1)
      }
    }
  }
  if (frame) {
    const x = 0.04 * w
    f.box(x, 0.971, 1.087, 1.066, 0.263, 0.289, 0xb55736, 4)
    f.box(x, 1.103, 1.074, 1.134, 0.073, 0.351, 0xc47c4c, 4)
    for (let k = -4; k <= 4; k++) {
      const u = x + k * 0.123,
        h = 1.201 + 0.084 * sin(k * 38.9),
        z = 1.138 + 0.048 * cos(k * 2.771)
      f.box(u, h, z, 0.127, 0.171, 0.139, k % 3 ? 0x47712e : 0x6c7c26, 11)
      if (f.near) {
        f.beam([u, h - 0.011, z], [u + 0.073, h + 0.184, z + 0.072], 0.017, 0x488237, 11)
        f.dome(u + 0.073, h + 0.176, z + 0.072, 0.079, 0.091, k % 2 ? 0xe3bc9f : 0xcf2351, 11, 5, 2)
      } else f.box(u, h + 0.096, z + 0.063, 0.081, 0.093, 0.069, k % 2 ? 0xd4b891 : 0xc02a48, 11)
    }
  }
  f.origin(...old)
}
function shutters(f, x, y, w, h, piece) {
  for (const k of [-1, 1]) {
    const off = x + k * (0.5 * w + piece * 0.5 + 0.033)
    f.box(off, y + h * 0.5, 0.116, piece, h, 0.091, white, -7)
    if (f.near) {
      for (let j = 1; j <= 14; j++)
        f.box(off, y + (h * j) / 15, 0.164, piece * 0.733, 0.036, 0.029, 0x232823, 7)
      for (let j of [0.073, 0.48, 0.927]) f.box(off, y + h * j, 0.167, piece, 0.051, 0.027, iron, 7)
      f.box(off + k * piece * 0.234, y + 0.531, 0.191, 0.057, 0.161, 0.038, gilt, 1)
    }
  }
}
function windows(f, m, side, w, n) {
  const { form: k, h, n: levels, plinth: base, eaves } = m
  const gap = w / n,
    b = w * 0.5,
    palace = k >= 8 && k < 10
  const top = side === 0
  f.wall(0, base, 0, w, h * levels, white, -(20 + k), n, levels)
  if (!f.mid) return
  f.sill(0, eaves - 0.172, 0.108, w + 0.163, 0.313, 0.348, pale, 17)
  f.sill(0, base - 0.112, 0.061, w + 0.061, 0.242, 0.211, k === 6 ? slate : sand, 17)
  if (k === 5 || k === 2 || k === 8 || k === 9) {
    for (let j = 1; j < levels; j++) {
      const y = base + j * h
      if (palace || j % 2 === 0 || f.detail) f.sill(0, y - 0.113, 0.047, w + 0.161, 0.227, 0.189, pale, 17)
    }
  }
  if (!f.detail) return
  f.sill(0, eaves - 0.461, 0.076, w + 0.117, 0.134, 0.261, stone, 17)
  if (palace) {
    for (let i = 0; i <= n; i++) {
      const x = i * gap - b
      f.sill(x, base, 0.094, i % 3 === 0 ? 0.326 : 0.172, h * levels, 0.283, pale, 17)
    }
    return
  }
  if (side > 0 && !f.near) return
  for (let j = 0; j < levels; j++) {
    const y = base + j * h
    if (j > 2 && !f.near && k !== 5 && k !== 2) continue
    const apron = k === 6 || k === 10 ? 0.185 : 0.203
    const width =
      k === 0 || k === 7 ? 0.421 : k === 2 || k === 4 ? 0.458 : k === 6 || k === 10 ? 0.682 : 0.52
    for (let i = 0; i < n; i++) {
      const x = (i + 0.5) * gap - b
      const panel = width * gap,
        teeth = y + h * apron
      if (!top && j > 2) continue
      f.sill(x, teeth - 0.113, 0.107, panel + 0.237, 0.147, 0.364, pale, 17)
      if (k !== 2 || j > 0) f.sill(x, y + h * 0.779, 0.055, panel + 0.224, 0.189, 0.219, sand, 17)
      if (top) {
        const height = h * (0.759 - apron)
        if ((k === 0 || k === 3 || k === 2 || k === 7) && i % 2 === 0)
          shutters(f, x, teeth, panel + 0.08, height, gap * (k === 3 ? 0.168 : 0.21))
        if (k === 2 || (k === 3 && j === 0) || (k === 5 && j % 2 === 0) || (k === 4 && j === 0)) {
          if (j === 0 || i % 2) balcony(f, x, teeth - 0.234, 0, gap * 0.84, j === 0 && i % 2 === 0)
        }
        if (f.near) {
          if ((k === 7 || k === 1 || k === 4) && j < 2) {
            f.arc(x, y + h * 0.631, 0.016, panel * 0.443, 0.436, 0.109, 0.131, pale, 17, 9)
            f.sill(x, y + h * 0.752, 0.169, 0.184, 0.326, 0.124, stone, 17)
          }
          for (const s of [-1, 1]) {
            f.box(x + s * panel * 0.5, teeth + height * 0.5, 0.058, 0.096, height, 0.121, stone, 17)
            if (j < 2) f.box(x + s * panel * 0.38, teeth - 0.231, 0.103, 0.134, 0.192, 0.161, pale, 17)
          }
        }
      }
    }
  }
  if (top || !side) {
    if (k !== 1 && k !== 6) {
      const y = base - 1
      f.box(-b + 0.203, eaves * 0.5, 0.213, 0.133, eaves, 0.141, k % 2 ? slate : oiled, 7)
      for (let j = 0; j < levels; j++) f.box(-b + 0.207, y + j * h, 0.213, 0.178, 0.081, 0.218, iron, 1)
    }
    if (f.near)
      for (let j = 0; j < n * 3; j++)
        f.sill(((j + 0.5) / (3 * n) - 0.5) * w, eaves - 0.342, 0.173, 0.143, 0.213, 0.286, stone, 17)
  }
}
function higher(f, m) {
  const { eaves: h, w, d, rise: r, form: k } = m
  const a = w * 0.5,
    b = d * 0.5
  f.patch(0, h, 0, w, d, slate, 17)
  const n = k === 8 ? 2 : 3
  for (let j = 0; j < n; j++) {
    const cx = a * (0.86 - 0.237 * j),
      cz = b * (0.793 - 0.204 * j)
    const base = h + (r * j) / n,
      top = h + (r * (j + 1)) / n
    for (let side = 0; side < 4; side++) {
      const old = f.pivot(0, base, 0, side * PI * 0.5)
      const width = side % 2 ? cz * 2 : cx * 2,
        z = side % 2 ? cx : cz
      f.wall(0, 0, z, width, top - base, white, -28, round(width / 2.84), 2)
      if (f.mid) f.box(0, top - base - 0.137, z, width + 0.456, 0.415, 0.572, pale, 17)
      f.origin(...old)
    }
    f.patch(0, top, 0, 2 * cx, 2 * cz, slate, 17)
  }
  const y = h + r
  if (k === 9) {
    f.turned(
      0,
      y,
      0,
      [
        [0, 3],
        [4.916, 1.721, 0x4b6f69, 7],
        [6, 1.622, gilt, 1],
        [14.115, 0.21, 0x6a7677, 7],
        [18.86, 0.034, iron],
        [19, 0, red, 3],
      ],
      f.detail ? 16 : 8,
    )
    f.light(0, y + 19, 0, 3.16, red)
  }
  if (f.mid) {
    for (const a of [-1, 1])
      for (const s of [-1, 1]) {
        f.box(w * a * 0.349, y - r * 0.5, d * s * 0.281, 1.213, r * 0.971, 1.281, stone, 17)
        f.box(w * a * 0.349, y - 0.433, d * s * 0.281, 0.326, 2.587, 0.359, cream, 3)
      }
    for (const side of [-1, 1]) {
      f.box(side * (a - 0.231), h * 0.5, b + 0.151, 1.172, h + 0.614, 0.753, pale, 17)
      f.box(side * (a - 0.289), h * 0.52, b + 0.559, 0.154, h * 0.918, 0.089, gilt, 1)
      if (k === 9) f.box(side * (a - 0.243), h * 0.5, -b - 0.284, 0.413, h + 0.316, 0.713, stone, 17)
    }
  }
}
function house(f, m, style) {
  const { w, d, form: k } = m
  for (let side = 0; side < 4; side++) {
    const [a, b] = side % 2 ? [d, w] : [w, d]
    const snap = f.pivot(0, 0, 0, side * PI * 0.5)
    const bays = round(
      a / (k === 6 || k === 10 ? 3.683 : k === 0 || k === 7 ? 3.422 : k === 9 ? 2.413 : 3.096),
    )
    f.origin(f.x + f.b * b * 0.5, f.y, f.z + f.a * b * 0.5, side * PI * 0.5)
    store(f, m, side, k >= 8 && k < 10 ? 7 : 3, a)
    if (style === m.key) windows(f, m, side, a, bays)
    f.origin(...snap)
  }
  if (style !== m.key) {
    f.box(0, m.plinth - 0.02, 0, m.w + 0.34, 0.357, m.d + 0.34, pale, 17)
    if (style === 'swirl') rotunda(f, m)
    else if (style === 'bell') domed(f, m)
    else if (style === 'keel') keel(f, m)
    else if (style === 'zephyr') zephyr(f, m)
    else throw new Error('Unexpected silhouette ' + style)
  } else if (k === 9 || k === 8) higher(f, m)
  else roofs(f, m)
}
export function warehouses(add) {
  const lots = streets().lots
  for (const m of types) {
    const far = m.form === 9 || m.form === 8
    const full = far ? [11, 47, 408, 6945] : [11, 32, 198, 4781]
    const quick = far ? [0, 24, 193, 5619] : [2, 14, 102, 3401]
    const row = lots.filter((o) => o.type === m.form)
    for (const style of new Set(row.map((o) => o.style)))
      add(
        m.key + (style === m.key ? '' : '-' + style),
        (f) => house(f, m, style),
        row.filter((o) => o.style === style),
        full,
        quick,
      )
  }
}
