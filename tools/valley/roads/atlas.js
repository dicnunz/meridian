// Rasterise plan and survey diagnostics straight from metres, at any
// scale. No camera frustum or per-frame visibility decisions involved.

import { execFileSync } from 'node:child_process'
import { X, Z, C, raw, woods, shift } from '../../../src/land.js'

const { round, ceil, floor, min, max, abs, hypot } = Math
const scale = (hex, f) => [(hex >> 16) * f, ((hex >> 8) & 255) * f, (hex & 255) * f]
export function map({ w = 1200, h = 940, x = 0, z = 0, span = C, lit = true } = {}) {
  const data = new Uint8ClampedArray(w * h * 3)
  const rate = w / span
  const fx = (u) => (u - x) * rate + w * 0.5,
    fz = (v) => (v - z) * rate + h * 0.5
  function pixel(a, b, c, alpha = 1) {
    if (a < 0 || a >= w || b < 0 || b >= h) return
    const index = (a + b * w) * 3
    for (let j = 0; j < 3; j++) data[index + j] += alpha * (c[j] - data[index + j])
  }
  function disc(a, b, r, c, alpha = 1) {
    if (a + r < 0 || a - r > w || b + r < 0 || b - r > h) return
    for (let u = max(0, floor(a - r)); u <= a + r + 1; u++)
      for (let v = max(0, floor(b - r)); v <= b + r + 1; v++) {
        let d = hypot(u - a, v - b)
        if (d < r + 0.5) pixel(u, v, c, alpha * min(1, r + 0.5 - d))
      }
  }
  function dot(u, v, r, hex, alpha = 1) {
    disc(fx(u), fz(v), r, scale(hex, 1), alpha)
  }
  function line(u, v, s, t, r, hex, alpha = 1) {
    let a = fx(u),
      b = fz(v),
      g = fx(s),
      j = fz(t)
    if (min(a, g) > w + r || max(a, g) < -r || min(b, j) > h + r || max(b, j) < -r) return
    const n = max(1, ceil(1.23 * hypot(g - a, j - b)))
    const c = scale(hex, 1)
    for (let k = 1; k <= n; k++) disc(a + ((g - a) * k) / n, b + ((j - b) * k) / n, r, c, alpha)
  }
  function rect(u, v, ww, hh, hex, alpha) {
    let a = fx(u),
      b = fz(v),
      rx = ww * rate,
      ry = hh * rate
    const c = scale(hex, 1)
    for (let i = max(0, round(a - rx)); i <= min(w - 1, round(a + rx)); i++)
      for (let j = max(0, round(b - ry)); j <= min(h - 1, round(b + ry)); j++) pixel(i, j, c, alpha)
  }
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let u = x + (i - w * 0.5) / rate,
        v = z + (j - h * 0.5) / rate
      if (abs(v) > 50000) continue
      let level = raw(u, v)
      let dh = raw(u - 39, v - 23) - raw(u + 39, v + 23)
      let light = min(1.29, max(0.534, 1 + 0.043 * dh))
      let tree = level < 4 ? 0 : woods(u, v)
      let col =
        level < 0
          ? scale(0x123346, max(0.342, 1 + level * 0.0075))
          : level < 3
            ? scale(0x547b87, 1)
            : level > 400
              ? scale(0xd5d5cf, 0.46 + 0.0006 * level)
              : level > 218
                ? scale(0x826d56, 0.82 + level * 0.00032)
                : tree > 0.59
                  ? scale(0x32453f, 1)
                  : scale(0x6c7053, 0.9 + level * 0.00084)
      pixel(i, j, col, lit && level > 0 ? 0.735 * light : 0.68)
    }
  function cells(callback) {
    const i0 = floor((x - span * 0.5) / X) - 1,
      i1 = ceil((x + span * 0.5) / X) + 1,
      j0 = max(-32, floor((z - (h * 0.5) / rate) / Z) - 1),
      j1 = min(32, ceil((z + (h * 0.5) / rate) / Z) + 1)
    for (let i = i0; i <= i1; i++)
      for (let j = j0; j <= j1; j++) callback(i, j, i * X + shift(j * Z), j * Z)
  }
  function save(file) {
    execFileSync('magick', ['-size', w + 'x' + h, '-depth', '8', 'rgb:-', '-quality', '97', file], {
      input: data,
    })
  }
  return { w, h, x, z, span, rate, dot, line, rect, cells, save }
}
