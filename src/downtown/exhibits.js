import { rng } from '../land.js'
import { panel } from '../counties/doors.js'
import { fit } from '../counties/showcase.js'
import { set, course, ebony, teak, brass, linen, copper } from './materials.js'
const { min, max, sin, cos, PI, floor } = Math
const ends = [-1, 1]
function gallery(B, r, x, y, z, w, col, type, id) {
  const a = min(w * 0.718, 1.548),
    h = a * (512 / 672)
  const cy = y + 0.749
  for (let s of ends) {
    const u = x + a * 0.345 * s
    B.box(u, y + 0.72, z - 0.052, 0.04, 1.661, 0.078, brass, 14)
    B.beam([u, y + 0.04, z + 0.239], [u, cy + 0.131, z - 0.068], 0.029, teak, 51)
    B.box(u, y + 0.034, z, 0.117, 0.074, 0.584, col, 14)
  }
  course(B, x, cy, z + 0.023, a + 0.174, h + 0.177, 0.098, col)
  course(B, x, cy, z + 0.039, a + 0.118, h + 0.128, 0.041, linen)
  panel(B, x, cy, z + 0.044, a, h, linen, 42 + (id % 5))
  const u = x + a * 0.287
  course(B, u, cy - h * 0.5 - 0.166, z + 0.059, 0.232, 0.079, 0.071, brass)
  for (let i = -2; i <= 2; i++)
    panel(B, u, cy - h * 0.5 - 0.167 + i * 0.01, z + 0.062, 0.174 - 0.049 * (i === 2), 0.004, ebony, 14)
}
function mobile(B, r, x, y, z, w, col, type, id) {
  const span = min(w * 0.712, 1.61)
  B.box(x, y + 0.12, z, w * 0.841, 0.221, 0.418, col, 14)
  B.box(x, y + 0.237, z, w * 0.864, 0.047, 0.434, brass, 14)
  const start = y + 0.249
  const a = span * 0.411
  const cy = start + a
  B.box(x, start + a * 0.5, z, 0.053, a, 0.062, brass, 14)
  for (let k = 0; k < 3; k++) {
    const theta = id + 3.9 * k
    const rx = a * (1 - 0.262 * k)
    const depth = 0.288 * sin(theta),
      e = k === 2 ? 0.619 : 1 - 0.227 * abs2(theta)
    function at(q) {
      return [x + rx * cos(q) * e, cy + rx * sin(q), z + depth * cos(q)]
    }
    const colour = k === 1 ? col : k === 0 ? brass : copper
    for (let j = 0; j < 20; j++) {
      const ph = j * 0.1 * PI
      const [u, v, b] = at(ph)
      const [u1, v1, b1] = at(ph + PI * 0.1)
      B.quad(
        [u - 0.016 * cos(ph), v - 0.016 * sin(ph), b],
        [u + 0.016 * cos(ph), v + 0.016 * sin(ph), b],
        [u1 + 0.016 * cos(ph + 0.1 * PI), v1 + 0.016 * sin(ph + 0.1 * PI), b1],
        [u1 - 0.016 * cos(ph + 0.1 * PI), v1 - 0.016 * sin(ph + 0.1 * PI), b1],
        colour,
        14,
      )
    }
  }
  B.tube(x, cy - 0.07, z, 0.084, 0.161, linen, 68, 9, 0.064)
}
function abs2(t) {
  return sin(t) * sin(t)
}
function conservatory(B, r, x, y, z, w, col, type, id) {
  const n = 2 + floor(r() * 2)
  const phase = r() * 2 * PI
  const tone = [0x34734a, 0x407130, 0x4b7d2c, 0x538343, 0x48653b, 0x417454]
  for (let j = 0; j < n; j++) {
    const u = x + w * 0.652 * ((j + 0.5) / n - 0.5)
    const root = z + (j - 1) * 0.042
    const a = 0.129 + 0.087 * r()
    const h = 1.59 * a
    const pot = id % 3 ? col : 0x9b4d2a
    B.tube(u, y, root, a * 0.631, h, pot, 14, 9, a)
    B.tube(u, y + h - 0.042, root, a + 0.014, 0.074, pot, 14, 9)
    B.tube(u, y + h + 0.016, root, a, 0.027, 0x3f291e, 51, 7)
    const hi = y + h + 0.02
    const height = 0.409 + 0.511 * r()
    B.box(u, hi + height * 0.5, root, 0.028, height, 0.036, 0x7a8d4a, 14)
    for (let i = 0; i < 12; i++) {
      const phi = phase + i * 2.399963 + j
      const gap = min(0.302, a * 1.51)
      const dx = sin(phi) * gap * (0.76 + 0.46 * r())
      const dz = cos(phi) * gap * 0.792
      const y0 = hi + i * height * 0.084
      const col = tone[(id + j + i) % 6]
      const ax = dx * 0.419,
        bz = dz * 0.421
      const x0 = u + dx * 0.513,
        z0 = root + dz * 0.5
      const ty = 0.164 + 0.239 * r()
      const f = col === tone[1] ? 1.17 : 0.918
      B.quad(
        [u, y0, root],
        [x0 + bz, y0 + ty * 0.387, z0 - ax],
        [u + dx, y0 + ty, root + dz],
        [x0 - bz, y0 + ty * 0.449, z0 + ax],
        col,
        78,
        1,
        1,
        f,
      )
      if (i % 3 === 1) {
        const px = u + dx * 0.783
        B.quad(
          [px - 0.057, y0 + ty - 0.057, z0],
          [px + 0.049, y0 + ty - 0.08, z0],
          [px + 0.063, y0 + ty + 0.03, z0 + 0.047],
          [px - 0.042, y0 + ty + 0.06, z0 + 0.039],
          id % 3 === 1 ? 0xec6863 : 0xe2c468,
          56,
        )
      }
    }
  }
}
const tables = { ...fit, gallery, craft: mobile }
export function displays(B, G, p, c) {
  if (p.compact || !G) return
  const { seed } = p
  const { glass, back, step, interval, count, line, plinth, colour, trim } = c
  const r = rng((seed * 67 + 1957) | 0)
  const z = back + (glass - back) * 0.487
  const base = plinth + 0.115
  const height = line - plinth - 0.085
  const good = height >= 1.663 && interval >= 1.182 && glass - back > 0.619
  set(B, p)
  set(G, p)
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5 - 0.5 * count) * step
    const span = interval - 0.122
    const hang = seed * 7 + 19 * i
    // Write one reflection over the finished case. Clips and strips
    // belong to the opaque panel, including the coloured edge of the glass.
    panel(G, x, (plinth + line) * 0.5, glass, interval + 0.022, line - plinth + 0.018, 0xc6dcd8)
    const mark = B.profiles.length
    const icon = c.content
    const thin = !good || span < 1.164 || height < 1.728 || (i % 3 === 1 && count > 4)
    if (thin) {
      const a =
        icon === 'florist'
          ? 80
          : icon === 'album'
            ? 32
            : icon === 'print'
              ? 96
              : icon === 'pantry'
                ? 16
                : icon === 'silk'
                  ? 64
                  : 0
      const h0 = min(1.626, height * 0.673, span * 1.483)
      const center = plinth + height * 0.478
      course(B, x, center, z + 0.031, h0 * 0.611, h0 + 0.112, 0.112, trim)
      panel(B, x, center, z + 0.038, h0 * 0.563, h0, linen, 600 + a + (hang % 16))
      for (let s of ends)
        B.box(x + s * 0.182, center + h0 * 0.408 + 0.294, z - 0.036, 0.024, 0.589, 0.041, trim, 14)
    } else {
      const product =
        icon === 'florist' && i % 3 !== 1
          ? conservatory
          : icon === 'gallery' && hang % 5 === 2
            ? mobile
            : tables[icon]
      const support = product === conservatory ? base : base + 0.061 + max(0, height - 2.14) * r() * 0.482
      course(B, x, support - 0.061, glass - 0.043, span + 0.144, 0.078, glass - back - 0.028, colour)
      // Leave a shadow behind the display and bring the brightest
      // tins, leaves and gilt frames close to the glass.
      product(B, r, x, support, z, min(span - 0.043, 2.267), colour, icon, hang)
    }
    for (let k = mark; k < B.profiles.length; k++) B.profiles[k] = (243 << 16) | (B.profiles[k] & 65535)
  }
}
