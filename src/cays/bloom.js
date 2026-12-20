import { streets } from './lots.js'
import { contents } from './supply.js'
import { toss } from './book.js'
import { iron, gilt, stone, cedar } from './joiner.js'
import { pot } from './pantry.js'
import { oval, leaflet } from './barrows.js'
const { PI, sin, cos, sqrt } = Math
const white = 0xffffff,
  seed = 0x814c17,
  nectar = 0xffc145
const leaves = [0x496626, 0x88a439, 0x345822, 0x2e6a31, 0x778632]
export function flower(
  f,
  x,
  y,
  z,
  r,
  a,
  incline,
  colour = white,
  style = 0,
  material = colour === white ? -67 : 67,
) {
  const u = sin(a),
    v = cos(a),
    j = sin(incline),
    k = cos(incline)
  const axis = [u * j, k, v * j]
  const at = (l, w, h) => [
    x + r * (v * l - u * k * w + axis[0] * h),
    y + r * (j * w + axis[1] * h),
    z + r * (-u * l - v * k * w + axis[2] * h),
  ]
  // Each petal has a darker throat, a rolled edge and a midrib.
  const n = style === 0 ? 10 : style === 1 ? 6 : 8
  const da = (PI * 2) / n
  if (!f.detail) {
    const m = f.mid ? 6 : 4
    for (let i = 0; i < m; i++) {
      const p = (i * 2 * PI) / m,
        b = ((i + 1) * 2 * PI) / m
      f.quad(
        at(0.092 * sin(p), 0.092 * cos(p), 0),
        at(sin(p), cos(p), 0.268),
        at(sin(b), cos(b), 0.268),
        at(0.092 * sin(b), 0.092 * cos(b), 0),
        colour,
        material,
        1,
        1,
        0.908 + 0.145 * sin(p * 5.3),
      )
    }
    if (f.mid) {
      const centre = at(0, 0, 0.31)
      oval(f, ...centre, 0.322 * r, 0.293 * r, 0.302 * r, nectar, 67, 5, 2)
    }
    return
  }
  const cup = style === 1
  const petal = (t, length, w, layer) => {
    const s = sin(t),
      c = cos(t)
    const p = (v, h) => {
      const rib = (0.07 + 0.907 * sin(PI * v) ** 0.51) * w
      const d = 0.119 + length * (cup ? 0.928 * sin(v * 1.846) : 0.902 * v)
      const slope = cup ? 1.17 * v - 0.264 * sin(PI * v) : 0.116 + 0.219 * sin(PI * v) - 0.041 * v
      const ht = slope + layer * 0.147 + rib * 0.269 * h * h + 0.056 * sin(t * 4.73 + v * 2.31)
      const span = h * rib
      return at(d * c + s * span, d * s - c * span, ht)
    }
    const many = f.near ? 5 : 3
    const rows = f.near ? 2 : 1
    for (let i = 0; i < many; i++) {
      const a = i / many,
        b = (i + 1) / many
      for (let h = 0; h < rows; h++) {
        const l = (h * 2) / rows - 1,
          j = l + 2 / rows
        f.quad(
          p(a, l),
          p(b, l),
          p(b, j),
          p(a, j),
          colour,
          material,
          1 / many,
          1 / rows,
          (0.657 + 0.431 * b) * (1 - 0.094 * h),
        )
      }
    }
  }
  for (let m = 0; m < n; m++) {
    const t = da * m
    const w = cup ? 0.557 : style === 2 ? 0.341 : 0.266
    petal(t, 1.04 + 0.092 * cos(t * 4.231), w, 0)
    if (f.near && style !== 0) petal(t + da * 0.415, 0.706 + 0.039 * cos(t * 5.434), w * 0.673, 1)
  }
  const point = at(0, 0, cup ? 0.667 : 0.317)
  oval(f, ...point, 0.304 * r, 0.231 * r, 0.313 * r, style === 2 ? seed : nectar, 67, f.near ? 10 : 6, 4)
  if (f.near)
    for (let m = 0; m < 7; m++) {
      const t = (m * 2 * PI) / 7
      f.beam(
        at(0.12 * sin(t), 0.123 * cos(t), 0.245),
        at(0.242 * sin(t), 0.243 * cos(t), cup ? 0.962 : 0.538),
        r * 0.087,
        gilt,
        67,
      )
    }
}
export function spray(f, x, y, z, h, r, style = 0, n = 9, col = white, key = 1) {
  const count = f.mid ? n : 4
  const random = toss(key)
  for (let j = 0; j < count; j++) {
    const k = (j + 0.172) / count,
      a = 2.39997 * j + 0.267 * (random() - 0.5)
    const reach = r * sqrt(k),
      dx = cos(a) * reach,
      dz = sin(a) * reach
    const v = h * (1 - k * 0.391) + 0.041 * random()
    const up = 0.092 + 1.143 * k + (random() - 0.5) * 0.474
    if (f.mid) f.beam([x, y, z], [x + dx, y + v, z + dz], f.detail ? 0.009 : 0.018, leaves[j % 5], 2)
    if (f.detail) {
      for (let s of [-1, 1]) {
        const t = 0.32 + 0.221 * s
        leaflet(
          f,
          x + dx * t,
          y + v * t,
          z + dz * t,
          a + s * 0.544,
          h * 0.256,
          0.025,
          h * 0.136,
          leaves[(j + 2) % 5],
        )
      }
    }
    if (j % 2 === 0)
      leaflet(
        f,
        x + dx * 0.692,
        y + v * 0.692,
        z + dz * 0.692,
        a + 0.291,
        h * 0.321,
        h * 0.119,
        h * 0.247,
        leaves[(j + 1) % 5],
      )
    const size = h * (style === 1 ? 0.111 : 0.166) * (0.847 + random() * 0.397)
    flower(f, x + dx, y + v, z + dz, size, PI * 0.5 - a, up, col, style)
  }
}
function cut(f, style) {
  f.box(0, 0.021, 0, 0.924, 0.047, 0.679, cedar, 2)
  if (!f.mid) {
    f.box(0, 0.206, -0.063, 0.787, 0.329, 0.421, slate, 7)
    f.box(0, 0.628, -0.034, 0.841, 0.28, 0.521, white, -67)
    return
  }
  for (let j = 0; j < 3; j++) {
    const middle = j === 1
    const x = (j - 1) * 0.309,
      z = middle ? 0.167 : -0.098
    const h = middle ? 0.276 : 0.409
    const body = middle ? 0x936539 : 0x56746d
    f.turned(
      x,
      0.04,
      z,
      [
        [0, 0.084],
        [0.019, 0.094, iron, 7],
        [h * 0.721, 0.12, body, 1],
        [h - 0.051, 0.116, body, 7],
        [h - 0.03, 0.134, gilt, 1],
        [h, 0.129, iron, 7],
        [h - 0.011, 0.099, iron, 7],
        [h - 0.064, 0, iron, 7],
      ],
      f.detail ? 14 : 7,
    )
    if (f.detail) f.arc(x, 0.227, z + 0.029, 0.157, 0.142, 0.012, 0.021, gilt, 1, 12, PI, 2 * PI)
    spray(
      f,
      x,
      h - 0.046,
      z,
      middle ? 0.36 : 0.478,
      middle ? 0.156 : 0.221,
      style,
      middle ? 7 : 9,
      white,
      324 + j + style * 13,
    )
  }
}
function rear(f) {
  for (let i of [-1, 1]) {
    pot(f, i * 0.221, 0.0, -0.005, 0.163, 0.226)
    spray(
      f,
      i * 0.221,
      0.196,
      -0.005,
      0.232,
      0.14,
      i < 0 ? 2 : 1,
      5,
      i < 0 ? 0xffb938 : 0xfab29a,
      772 + 13 * i,
    )
  }
}
// Large terracotta planters outside the two hall gates, with ridged
// lips, chamfered feet, and a low ring of sun- and shade-loving flowers.
export function planter(f) {
  const body = 0xb2714c
  f.turned(
    0,
    0,
    0,
    [
      [0.0, 0.994],
      [0.085, 1.154, iron, 7],
      [0.165, 1.113, body, 4],
      [0.248, 1.031, stone, 17],
      [0.651, 1.259, body, 4],
      [0.679, 1.284, gilt, 1],
      [0.766, 1.317, body, 4],
      [0.853, 1.304, stone, 17],
      [0.854, 1.132, stone, 17],
      [0.756, 1.09, body, 4],
      [0.761, 0, 0x513722, 0],
    ],
    f.detail ? 30 : f.mid ? 18 : 10,
  )
  if (!f.mid) return
  for (let j = 0; j < 21; j++) {
    const a = (j * 2 * PI) / 21,
      r = 0.811
    const x = r * sin(a),
      z = r * cos(a),
      b = PI * 0.5 - a
    for (let i = 0; i < 5; i++)
      leaflet(
        f,
        x,
        0.76,
        z,
        b - 0.861 + 0.421 * i,
        0.34 + 0.14 * sin(j * 41.816),
        0.119,
        0.37 + 0.149 * cos(i * j * 1.144),
        leaves[(j + i) % 5],
      )
    if (j % 2) continue
    const c = j % 3 === 0 ? 0xf65347 : 0xffbd43
    if (f.detail) {
      const before = f.near
      f.near = false
      spray(f, x, 0.753, z, 0.469 + 0.128 * cos(j * 1.675), 0.197, 2, 4, c, 517 + j)
      f.near = before
    } else flower(f, x, 0.991, z, 0.231, b, 0.2, c, 2)
  }
}
export function bloom(add) {
  const { sections } = contents()
  const { pots } = streets().mercato
  for (let j = 0; j < 3; j++) {
    const stalls = sections.florist.filter((o) => o.merchant.number === [2, 7, 15][j])
    add('petal' + j, (f) => cut(f, j), stalls, [1.955, 5.279, 14.06, 35], [0, 2.217, 8.464, 23])
  }
  add('roses', rear, sections.vase, [1, 5, 11.319, 27], [0, 0, 7.211, 18])
  add('pots', planter, pots, [5, 32, 97], [0, 18, 59])
}
const slate = 0x526065
