// Loaves are scored when the skin is still soft. The crack widens at
// its centre. Two strands and the loop on the crown are baked colours.
import { contents } from './supply.js'
import { pale, cedar, oiled, cream } from './joiner.js'
import { oval } from './barrows.js'
const { PI, sin, cos, sqrt } = Math
const wheat = 0xe9ae5c,
  swirl = 0x994417,
  white = 0xffffff
function bun(f, x, y, z, r, w, h) {
  const n = f.near ? 19 : f.detail ? 12 : f.mid ? 7 : 5
  oval(f, x, y, z, r, h, w, white, -64, n, f.near ? 9 : f.detail ? 6 : 4)
  if (!f.detail) return
  for (let i = -1; i <= 1; i++) {
    const v = (t, s) => {
      const a = (t - 0.5) * 1.167,
        b = i * 0.511 + 0.207 * a + s * sin(t * PI) * 0.121
      return [x + a * r, y + 0.002 + h * sqrt(1 - a * a - b * b), z + w * b]
    }
    for (let j = 0; j < 6; j++) {
      const a = j / 6,
        b = (j + 1) / 6
      f.quad(v(a, -1), v(b, -1), v(b, 1), v(a, 1), wheat, 64, 0.033, 0.016)
    }
  }
  if (!f.near) return
  for (let j = 0; j < 15; j++) {
    const a = (2 * PI * j) / 15,
      t = 0.341 + 0.319 * (0.5 + 0.5 * sin(j * 17.21))
    const p = x + r * t * sin(a),
      q = z + w * t * cos(a)
    const k = y + 0.003 + h * sqrt(1 - t * t)
    f.beam([p - 0.003, k, q - 0.005], [p + 0.003, k + 0.001, q + 0.005], 0.0033, cream, 64)
  }
}
function whirl(f, x, y, z) {
  oval(f, x, y, z, 0.134, 0.066, 0.132, white, -64, f.near ? 16 : 10, f.detail ? 5 : 3)
  if (!f.detail) return
  const at = (t) => {
    const r = 0.008 + t * 0.114
    return [x + r * cos(t * 17.86), y + 0.068 * sqrt(1 - (r / 0.133) ** 2), z + r * sin(t * 17.86)]
  }
  const n = f.near ? 58 : 25
  for (let j = 0; j < n; j++) f.beam(at(j / n), at((j + 1) / n), 0.009, swirl, 64)
}
function bakery(f, loaf) {
  f.box(0, 0.044, 0, 0.976, 0.074, 0.733, cedar, 2)
  if (!f.mid) {
    f.box(0, 0.168, 0, 0.898, 0.224, 0.664, white, -64)
    return
  }
  for (let i of [-1, 1]) {
    f.box(0.0, 0.098, i * 0.366, 0.944, 0.057, 0.043, pale, 2)
    f.box(0.469 * i, 0.092, 0, 0.061, 0.086, 0.733, pale, 2)
  }
  if (f.detail) for (let k = 0; k < 8; k++) f.patch(0.0, 0.084, k * 0.081 - 0.29, 0.872, 0.043, oiled, 2)
  if (!loaf)
    for (let i = -1; i <= 1; i++)
      for (let j = -1; j <= 1; j++) {
        const x = i * 0.291,
          z = j * 0.211
        if (j === 1) whirl(f, x, 0.136, z)
        else bun(f, x, 0.154, z, 0.128, 0.103, 0.079)
      }
  else
    for (let i = -1; i <= 1; i++) {
      const x = i * 0.28
      bun(f, x, 0.189, 0.0, 0.13, 0.292, 0.125)
      if (i !== 1) bun(f, x + 0.121, 0.372, 0.0, 0.123, 0.236, 0.107)
    }
}
function rear(f) {
  if (!f.mid) {
    f.box(0, 0.171, 0.0, 0.877, 0.319, 0.327, white, -64)
    return
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.331
    bun(f, x, 0.138, 0.0, 0.156, 0.223, 0.135)
    if (j <= 0) bun(f, x + 0.177, 0.346, -0.02, 0.142, 0.204, 0.118)
  }
}
export function bakeryRows(add) {
  const { sections } = contents()
  for (const i of [false, true]) {
    const list = sections.bread.filter((q) => (q.merchant.number === 13) === i)
    add(
      i ? 'batard' : 'pastry',
      (f) => bakery(f, i),
      list,
      [2.798, 7.83, 15.741, 46],
      [0, 3.681, 9.633, 32],
    )
  }
  add('bread-back', rear, sections['loaf-stock'], [2.546, 5.212, 12, 43], [0, 1, 9.433, 26])
}
