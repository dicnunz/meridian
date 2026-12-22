import {
  ink,
  ivory,
  steel,
  ash,
  gilt,
  black,
  silver,
  plum,
  spruce,
  shadow,
  pair,
  pick,
  white,
} from './kit.js'
import { preserve } from './fruit.js'
const { PI } = Math
function cup(S, x, y, z, c, r = 0.079, n = 9) {
  const h = r * 1.258
  S.lathe(
    x,
    y,
    z,
    r,
    h,
    [
      [0, 0.513],
      [0.53, 0.853],
      [1, 1],
      [1, 0.804, shadow],
      [0.885, 0.711],
      [0.854, 0],
    ],
    c,
    14,
    n,
  )
  S.arc(x + r * 0.939, y + h * 0.58, z, r * 0.412, r * 0.383, r * 0.135, c, 8, -1.662, 3.308)
}
function teaService(S, x, y, z, c) {
  const r = 0.216
  S.lathe(
    x,
    y,
    z,
    r,
    0.444,
    [
      [0, 0.43],
      [0.08, 0.563],
      [0.273, 0.874],
      [0.469, 1],
      [0.683, 0.934],
      [0.772, 0.652, gilt],
      [0.804, 0.639],
      [0.883, 0.418],
      [0.89, 0.077, gilt],
      [0.953, 0.134],
      [1, 0],
    ],
    c,
    14,
    14,
  )
  S.arc(x - 0.205, y + 0.211, z, 0.109, 0.117, 0.029, c, 14, PI * 0.41, PI * 1.226, 0.024)
  S.beam([x + 0.136, y + 0.139, z], [x + 0.269, y + 0.211, z], 0.081, c)
  S.beam([x + 0.251, y + 0.185, z], [x + 0.302, y + 0.324, z], 0.064, c)
  S.beam([x + 0.301, y + 0.314, z], [x + 0.352, y + 0.361, z], 0.044, c)
  S.lip(x + 0.352, y + 0.36, z + 0.03, 0.069, 0.019, 0.057, gilt)
}
function tinware(S, y) {
  const colours = [0xbc9667, 0x675346, 0x455d55, 0x8f3227, 0x565552, 0xb4593a]
  const n = 4 + (S.variant % 2)
  for (let i = 0; i < n; i++) {
    const x = ((i - (n - 1) * 0.5) * 1.66) / n
    const k = S.key + i
    preserve(
      S,
      x,
      y,
      0,
      n === 4 ? 0.153 : 0.122,
      pick([1, 0, 6, 11, 8], k),
      pick(colours, k),
      S.variant !== 1,
    )
  }
}
function roast(S, y) {
  const c = [0x95564a, ink, 0xb48351, spruce, 0x774931]
  const items = ['House', 'Decaf', 'Filter', 'Single', 'Dark']
  for (let i = -2; i < 3; i++) {
    const x = i * 0.326,
      h = 0.288 + 0.111 * S.r()
    const tone = pick(c, S.key + i)
    S.lip(x, y + 0.407 * h, 0.146, 0.281, 0.814 * h, 0.259, tone, 56, 1)
    S.quad(
      [x - 0.141, y + 0.81 * h, 0.146],
      [x + 0.141, y + 0.81 * h, 0.146],
      [x + 0.113, y + h, 0.061],
      [x - 0.113, y + h, 0.061],
      tone,
    )
    S.lip(x, y + h, 0.082, 0.248, 0.033, 0.059, ash, 51)
    S.face(x, y + h * 0.396, 0.151, 0.166, 0.166, ivory, 311)
    S.face(x, y + 0.039, 0.153, 0.147, 0.052, ink, 914)
    S.text(x, y + 0.038, 0.159, 0.116, 0.027, pick(items, S.key + i), ink, 916, 1)
  }
}
function machine(S, x, y, c) {
  S.lip(x, y + 0.055, 0.204, 0.968, 0.111, 0.492, ink)
  S.lip(x, y + 0.107, 0.233, 1.022, 0.043, 0.531, silver, 9)
  S.lip(x, y + 0.314, -0.055, 0.941, 0.386, 0.222, c)
  S.lip(x, y + 0.546, 0.131, 1.008, 0.276, 0.403, c)
  S.lip(x, y + 0.662, 0.15, 1.069, 0.039, 0.424, S.trim)
  S.lip(x, y + 0.701, 0.121, 0.993, 0.037, 0.396, black, 9)
  S.face(x, y + 0.49, 0.139, 0.953, 0.021, silver)
  S.face(x, y + 0.547, 0.142, 0.944, 0.091, ink)
  for (let i of pair) {
    const u = x + i * 0.216
    S.disc(x + i * 0.44, y + 0.58, 0.159, 0.053, ink, 14, 10)
    S.disc(x + i * 0.44, y + 0.58, 0.181, 0.037, silver, 14, 10)
    S.tube(u, y + 0.334, 0, 0.067, 0.093, silver, 14, 9)
    S.tube(u, y + 0.306, 0, 0.018, 0.041, gilt, 14, 7)
    S.beam([u, y + 0.373, 0], [u + i * 0.128, y + 0.343, 0.181], 0.029, steel)
    S.beam([u + i * 0.103, y + 0.35, 0.147], [u + i * 0.201, y + 0.322, 0.241], 0.049, black)
    for (let j = 0; j < 4; j++)
      S.disc(
        u + (j - 1.5) * 0.062,
        y + 0.549,
        0.148,
        0.017,
        j === 3 ? 0x8bd487 : steel,
        j === 3 ? 68 : 14,
        7,
      )
    cup(S, u, y + 0.128, 0.021, ivory, 0.087)
    S.beam([x + i * 0.398, y + 0.433, -0.032], [x + i * 0.457, y + 0.197, 0.047], 0.019, silver)
  }
  for (let j = -1; j < 2; j++) cup(S, x + j * 0.219, y + 0.716, -0.01, j === 0 ? S.paint : ivory, 0.062)
  S.stencil(x, y + 0.533, 0.151, 0.127, 0.074, 'M', black, 916)
}
function board(S, x, y, w, style) {
  const height = 0.955
  S.lip(x, y, -0.082, w, height, 0.043, ash, 51)
  S.face(x, y, -0.066, w - 0.049, height - 0.049, ink, 914)
  S.text(
    x,
    y + 0.318,
    -0.058,
    w * 0.82,
    0.097,
    S.variant === 3 ? 'BAKES' : style ? 'ESPRESSO' : 'TEA',
    ink,
    916,
    0,
    0.125,
  )
  S.face(x, y + 0.201, -0.052, w * 0.736, 0.007, ivory)
  const list =
    S.variant === 3
      ? ['Shortbread', 'Madeleine', 'Brioche', 'Lemon tart', 'Muffin']
      : style
        ? ['Short', 'Double', 'Mocha', 'Latte', 'Macchiato']
        : ['Earl Grey', 'Green', 'Assam', 'Oolong', 'White']
  for (let j = 0; j < list.length; j++) {
    const a = y + 0.129 - 0.111 * j
    const name = list[j]
    S.text(x - w * 0.112, a, -0.049, w * 0.539, 0.047, name, ink, 916, 2)
    S.text(
      x + w * 0.262,
      a,
      -0.047,
      w * 0.201,
      0.042,
      ['2.90', '3.25', '4.50', '4.25', '3.60'][j],
      ink,
      916,
      1,
    )
  }
}
export function brew(S) {
  const k = S.variant,
    coffee = S.card.genre === 'coffee'
  const shop = coffee ? roast : tinware
  const base = 0.169 + S.r() * 0.151
  const high = base + 0.627
  S.stand(0, base, 1.849, 0.538)
  if (k === 1 || k === 4) {
    S.poles(high + 0.917)
    S.table(0, high)
    S.table(0, high + 0.573)
    if (k === 1) shop(S, base)
    else for (let j = -2; j <= 2; j++) cup(S, j * 0.321, base, 0, j & 1 ? S.paint : ivory, 0.101)
    shop(S, high)
    if (k === 1) {
      if (!coffee) teaService(S, 0, high + 0.573, 0, gilt)
      else for (let i = -2; i <= 2; i++) cup(S, i * 0.327, high + 0.573, 0, i % 2 ? white : S.paint, 0.106)
    } else shop(S, high + 0.573)
    S.ticket(0.524, high, 0.231, S.key, 6, 13)
    return
  }
  const dir = k % 2 === 0 ? 1 : -1
  const level = k === 0 || k === 5 ? base : high
  const x = dir * 0.319,
    v = dir * -0.594
  if (level === high) {
    S.poles(high, 0.777)
    S.table(0, high, 1.843, 0.061, 0.614)
    shop(S, base)
  }
  if (coffee) machine(S, x, level, k === 3 ? plum : S.paint)
  else {
    teaService(S, x, level, -0.066, k === 2 ? 0xa1623e : k === 5 ? S.paint : ivory)
    for (let i of pair) cup(S, x + i * 0.302, level, 0.111, i === 1 ? S.back : ivory, 0.074)
    if (k === 3 || k === 6) {
      S.lip(x, level + 0.449, -0.258, 0.046, 0.945, 0.054, S.trim)
      S.plaque(x, level + 0.753, -0.209, 0.264, 0.496, 622)
    }
  }
  S.lip(v, level + 0.441, -0.141, 0.038, 0.886, 0.07, S.trim)
  if (k === 5 || k === 2)
    S.plaque(v, level + 0.627, -0.079, 0.438, 0.838, coffee ? 618 : k === 2 ? 622 : 628)
  else if (k === 6) {
    S.lip(v, level + 0.478, -0.101, 0.53, 0.821, 0.094, S.back, 51)
    S.stencil(v, level + 0.687, -0.09, 0.468, 0.179, coffee ? 'ROAST' : 'BLEND')
    S.stencil(v, level + 0.457, -0.09, 0.438, 0.201, S.card.brand, ink, 916)
    S.face(v, level + 0.223, -0.078, 0.195, 0.199, ivory, coffee ? 311 : 304)
  } else board(S, v, level + 0.627, 0.59, coffee)
  S.ticket(v + 0.114, level, 0.116, S.key, 2, 5)
  if (level === base) {
    S.poles(base + 1.234, 0.822, -0.239)
    S.table(0, base + 1.236)
    shop(S, base + 1.236)
  }
}
