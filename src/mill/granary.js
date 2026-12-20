// Timber elevators, a drying and bagging shed and two storage bins.
// The main crib casts a shadow to the kerb. Keep the service lane
// between the bins and the bagging room open on foot and by bicycle.
import { Batch } from '../batch.js'
import { place } from '../counties/shell.js'
import { ground, rng } from '../land.js'
import { elevator, stairProfile, townCode, roots, ends } from './works.js'
import { imprint } from './letterpress.js'
const { abs, max, sin, cos, PI, hypot } = Math
const zinc = 0x999f9f,
  steel = 0x5c6460,
  graphite = 0x444440,
  cement = 0x999280
const bronze = 0xbc8a4d,
  pipe = 0x7f827b,
  coal = 0x2e3738,
  white = 0xd9d5bd
const iron = 0x6f5542,
  yellow = 0xd28b18,
  lamp = 0xffd9a1
const both = [-1, 1]
const colours = [
  [0xc6c1a5, 0x9e2f24, 0x685049],
  [0x913722, 0xf1e6cd, 0x696259],
  [0xe0ceab, 0x2f5e5a, 0x416059],
  [0xb36a39, 0x69331d, 0x64483e],
  [0xe1dccb, 0x323d48, 0x51413a],
  [0xa49071, 0x673923, 0x405154],
  [0x974132, 0xd1b890, 0x483e3b],
  [0xbab298, 0x7f3420, 0x884230],
]
function plinth(B, q, base, y, layer = 0.089) {
  const h = y - base
  B.box(q.x, y - h / 2, q.z, q.w + layer, h, q.d + layer, cement, 64)
}
// Integral rectangular sections, continuous ridges and overhanging sheet.
function gable(B, q, paint, rise, surface, rich) {
  const { x, z, w, d, h } = q
  const left = x - w * 0.5,
    right = x + w * 0.5
  const pitch = h + rise
  for (let t of both) {
    const edge = z + t * d * 0.5
    const top = [x, pitch, edge]
    B.quad([left, h, edge], [right, h, edge], top, top, paint, 4, w, rise, t > 0 ? 1 : 0.72)
    const outer = x + t * (w * 0.5 + 0.334)
    const eave = h - (0.334 * rise) / (w * 0.5)
    const l = z - d * 0.5 - 0.32,
      r = z + d * 0.5 + 0.32
    const a = [outer, eave, l],
      b = [outer, eave, r],
      c = [x, pitch, r],
      e = [x, pitch, l]
    B.quad(a, b, c, e, surface, 9, d + 0.64, hypot(outer - x, pitch - eave), t > 0 ? 0.873 : 1.06)
    if (rich) {
      B.beam(a, b, 0.207, graphite, 14)
      B.beam(a, e, 0.21, paint, 51)
      B.beam(b, c, 0.21, paint, 51)
      B.box(outer, eave - 0.136, z, 0.119, 0.12, d + 0.67, zinc, 14)
    }
  }
  if (rich) B.box(x, pitch + 0.076, z, 0.29, 0.149, d + 0.922, zinc, 14)
}
function aperture(B, x, y, z, w, h, count, face = 1, rim = white, light = 0x586362) {
  const line = face * 0.064
  B.box(x, y, z, w + 0.16, h + 0.16, 0.12, rim, 14)
  B.box(x, y, z + line, w, h, 0.077, light, 5)
  for (let t = 1; t < count; t++)
    B.box(x + w * (t / count - 0.5), y, z + 2 * line, 0.057, h, 0.039, rim, 14)
  B.box(x, y, z + 2 * line, w, 0.046, 0.039, rim, 14)
  B.box(x, y - h * 0.5 - 0.08, z + line, w + 0.243, 0.087, 0.188, rim, 14)
}
function rail(B, from, to, y, z, colour = yellow, space = 2.231) {
  const n = Math.ceil(abs(from - to) / space)
  for (let j = 0; j <= n; j++)
    B.box(from + ((to - from) * j) / n, y + 0.532, z, 0.058, 1.151, 0.056, colour, 14)
  for (let h of [0.502, 1.068])
    B.box((from + to) / 2, y + h, z, abs(from - to) + 0.086, 0.048, 0.048, colour, 14)
}
function plate(B, x, y, z, w, d, c, s) {
  B.box(x, y, z, w, 0.117, d, c, 14)
  B.box(x, y + 0.073, z + d * 0.47, w, 0.171, 0.091, s, 14)
}
function circular(B, x, y, z, r, ty, wall, top, n = 20) {
  for (let j = 0; j < n; j++) {
    const angle = (2 * PI * j) / n,
      next = (2 * PI * (j + 1)) / n
    const q = (t) => [x + sin(t) * r, y, z + cos(t) * r]
    const p = (t) => [x + sin(t) * r, ty, z + cos(t) * r]
    const a = q(angle),
      b = q(next),
      c = p(next),
      d = p(angle)
    const s = B.st.length
    B.quad(a, b, c, d, wall, top, 1, ty - y)
    const u = (j * 30) / n + (B.a < 0 ? 15 : 0),
      v = u + 30 / n
    B.st[s] = B.st[s + 6] = u
    B.st[s + 2] = B.st[s + 4] = v
  }
}
function hoop(B, x, y, z, r, tone, n = 24, lip = 0.065, width = 0.108) {
  const at = (j, y, R) => {
    const a = (2 * PI * j) / n
    return [x + sin(a) * R, y, z + cos(a) * R]
  }
  for (let j = 0; j < n; j++) {
    const r1 = r + lip
    const a = at(j, y, r1),
      b = at(j + 1, y, r1),
      c = at(j + 1, y + width, r1),
      d = at(j, y + width, r1)
    const shade = 0.883 + 0.141 * sin(((j + 0.5) * 2 * PI) / n)
    const w = (r * PI * 2) / n
    B.quad(a, b, c, d, tone, 14, w, width, shade)
    B.quad(
      c,
      d,
      at(j, y + width, r - 0.034),
      at(j + 1, y + width, r - 0.034),
      tone,
      14,
      w,
      lip,
      shade * 1.186,
    )
  }
}
function store(B, b, q, level, ink, trim, detail, roof) {
  const { x, z, r, h } = q
  const low = b.min - b.y
  const concrete = !!(b.seed & 128)
  const cover = concrete ? 0xc7bda6 : 0xb6b9b3
  const n = level === 2 ? 40 : level ? 18 : 9
  const top = h + (concrete ? 0.77 : 1.851)
  const peak = concrete ? r * 0.366 : 0.483
  if (level) B.tube(x, low, z, r + 0.146, 0.544 - low, cement, 64, n)
  if (ink) circular(ink, x, 0.52, z, r, h, cover, concrete ? 4 : 3, n)
  else B.tube(x, level ? 0.521 : low, z, r, h - (level ? 0.521 : low), cover, level ? 9 : 0, n)
  B.tube(x, h - 0.007, z, r + 0.129, top - h + 0.007, concrete ? steel : zinc, 9, n, peak)
  B.tube(x, top - 0.021, z, 0.492, 0.836, iron, 14, level ? 12 : 6)
  B.column(x, (top + low) * 0.5, z, r + 0.141, top - low)
  if (!level) return
  B.tube(x, top + 0.78, z, 0.671, 0.19, zinc, 14, 12, 0.426)
  if (!trim)
    for (let w of [1.42, h - 1.36, h - 0.188])
      B.tube(x, w, z, r + 0.033, 0.116, concrete ? roof : steel, 14, n)
  if (!trim) return
  for (let w of [1.57, h * 0.43, h * 0.716, h - 0.071]) hoop(trim, x, w, z, r, concrete ? iron : steel, n)
  const pitch = (2 * PI) / 20
  for (let j = 0; j < 20; j++) {
    const a = j * pitch
    if (!concrete)
      trim.beam(
        [x + (r + 0.123) * sin(a), h + 0.021, z + (r + 0.123) * cos(a)],
        [x + peak * sin(a), top + 0.033, z + peak * cos(a)],
        0.067,
        steel,
        14,
      )
    if (j % 4 === 0) {
      const w = x + (r - 0.894) * sin(a),
        d = z + (r - 0.894) * cos(a)
      trim.tube(w, h + 0.135, d, 0.174, 0.771, graphite, 14, 6)
      trim.tube(w, h + 0.88, d, 0.231, 0.119, zinc, 14, 6, 0.19)
    }
    if (j % 2 === 0 || concrete) continue
    const p = (s, t) => [x + (r + s) * sin(a), t, z + (r + s) * cos(a)]
    trim.beam(p(0.056, 0.57), p(0.056, h), 0.092, pipe, 14)
    for (let y = 0.927; y < h - 0.42; y += 3.394) detail.beam(p(0.082, y), p(0.114, y), 0.127, coal, 14)
  }
  // Hatch and discharge control below the apron.
  for (let s of both) {
    const side = z < 0 ? -1 : 1
    const zz = z + side * (r + 0.021)
    if (s < 0) {
      trim.box(x, 1.62, zz, 1.27, 2.14, 0.164, graphite, 14)
      trim.box(x, 1.64, zz + side * 0.092, 1.147, 1.997, 0.084, iron, 9)
      imprint(ink, 20, x, 1.98, zz + side * 0.147, 0.718, 0.354, side, 1)
      for (let v of [-1, 1]) {
        detail.box(x + 0.49, 1.57 + 0.781 * v, zz + 0.172 * side, 0.279, 0.062, 0.052, graphite, 14)
        detail.box(x - 0.481, 1.4 + 0.046 * v, zz + 0.194 * side, 0.043, 0.069, 0.167, steel, 14)
      }
      detail.box(x - 0.481, 1.399, zz + 0.269 * side, 0.044, 0.192, 0.047, pipe, 14)
    } else {
      for (let u of both)
        detail.tube(x + u * 0.964, low, zz + side * 0.536, 0.081, 1.456 - low, yellow, 14, 10)
      trim.box(x, 0.598, zz + side * 0.288, 1.412, 0.115, 0.658, cement, 64)
      trim.block(x, 0.317, zz + side * 0.288, 1.412, 0.682, 0.658)
    }
  }
  // Ladder on the outside, fitted to the same curve as its hoop cage.
  const side = x > 0 ? 1 : -1
  const edge = x + (r + 0.335) * side
  for (let s of both) {
    trim.box(edge, h * 0.5 + 0.692, z + s * 0.295, 0.083, h + 0.791, 0.061, steel, 14)
    for (let w = 1.61; w < h + 0.516; w += 2.26)
      trim.box(edge - side * 0.17, w, z + s * 0.295, 0.516, 0.065, 0.078, iron, 14)
  }
  for (let y = 0.779; y < h + 1.142; y += 0.319)
    trim.beam([edge, y, z - 0.318], [edge, y, z + 0.318], 0.047, zinc, 14)
  for (let w = 2.67; w < h + 0.598; w += 1.732) {
    const curve = (j) => [
      edge + side * (0.146 + 0.483 * sin(j * PI * 0.125)),
      w,
      z + 0.48 * cos(j * PI * 0.125),
    ]
    for (let j = 0; j < 8; j++) trim.beam(curve(j), curve(j + 1), 0.042, yellow, 14)
    for (let s of both) trim.box(edge, w, z + s * 0.377, 0.322, 0.051, 0.181, steel, 14)
  }
  for (let j of [1, 3, 5, 7]) {
    const v = j * PI * 0.125
    trim.box(
      edge + side * (0.146 + 0.483 * sin(v)),
      h * 0.5 + 1.581,
      z + 0.48 * cos(v),
      0.038,
      h - 2.33,
      0.041,
      steel,
      14,
    )
  }
}
function platform(B, b, s, edgeX, w, d) {
  const { x, edge, curb, run, rise, n } = stairProfile(b, s)
  const low = b.min - b.y - 0.38
  const face = edge - s * d * 0.5
  B.box(edgeX, (curb + low) * 0.5, face, w, curb - low, d, cement, 64)
  // Connect the lowest tread to the landing. The height query
  // can now follow the upper surface right across a steep hillside.
  const width = 1.587
  for (let j = n; j > 0; j--) {
    const z = edge + (s * run * (j - 0.5)) / n
    const top = curb - j * rise
    B.box(x, top - 0.102, z, width, 0.207, run / n + 0.01, steel, 14)
    B.box(x, top + 0.012, z + s * ((run / n) * 0.5 - 0.026), width + 0.034, 0.036, 0.06, yellow, 14)
    B.block(x, top - 0.095, edge + s * ((run * j) / n - d) * 0.5, width, 0.208, (run * j) / n + d)
  }
  for (let t of both) {
    const u = x + t * width * 0.5
    const far = edge + run * s
    B.beam([u, curb - 0.089, edge], [u, curb - rise * n - 0.207, far], 0.183, graphite, 14)
    B.box(u, curb + 0.436, edge, 0.064, 1.076, 0.074, yellow, 14)
    B.box(u, curb + 0.332 - rise * n, far, 0.065, 1.231, 0.08, yellow, 14)
    B.block(u, curb + 0.317, edge, 0.085, 1.277, 0.121)
    B.block(u, curb + 0.282 - rise * n, far, 0.089, 1.289, 0.123)
    for (let h of [0.432, 0.941])
      B.beam([u, curb + h, edge], [u, curb + h - rise * n, far], 0.06, yellow, 14)
  }
  // Give the horizontal piece several stepping stones under its
  // contact plane, so an occupant can traverse it at any chainage.
  for (let height = low + 0.916; height < curb - 0.01; height += 0.913)
    B.block(edgeX, height - 0.437, face, w, 0.873, d)
  B.block(edgeX, (curb + low) * 0.5, face, w, curb - low, d)
}
function headhouse(B, b, q, level, ink, trim, detail, col, brand) {
  const [paint, rim, roof] = col
  const low = b.min - b.y
  const { x, z, w, d, h } = q
  const grain = b.seed & 2 ? 4 : 9
  const style = b.seed % 3
  const y = 2.31
  plinth(B, q, low, y)
  B.box(x, (y + h) * 0.5, z, w, h - y, d, paint, grain)
  B.block(x, (low + h) * 0.5, z, w, h - low, d)
  gable(B, q, paint, 2.126, roof, level > 0)
  if (!level) return
  const tower = { x, z, w: 5.343, h: h + 3.829, d: 5.827 }
  if (style !== 2) {
    B.box(x, h + 2.091, z, tower.w, 3.476, tower.d, rim, grain)
    gable(B, tower, rim, 1.173, roof, true)
  }
  B.box(x, h - 2.21, z, w + 0.211, 0.309, d + 0.191, rim, 14)
  B.box(x, 8.348, z, w + 0.216, 0.244, d + 0.171, rim, 14)
  for (let s of both)
    for (let t of both) B.box(x + (s * w) / 2, (h + y) / 2, z + (t * d) / 2, 0.239, h - y, 0.246, rim, 51)
  if (!trim) return
  const mid = h - 6.32
  for (let s of both) {
    const edge = z + s * d * 0.5
    if (style !== 2) {
      aperture(trim, x, h + 2.923, z + s * tower.d * 0.5, 3.878, 1.046, 6, s, white, 0x263a41)
    }
    for (let y of [h - 1.343]) {
      for (let i = -2; i <= 2; i++)
        aperture(trim, x + i * 2.336, y, edge, 1.364, 0.883, 2, s, rim, 0x375052)
    }
    const eave = h - 2.867
    trim.box(x, mid, edge + s * 0.069, 11.973, 5.958, 0.146, rim, 51)
    imprint(ink, brand, x, mid, edge + s * 0.161, 11.789, 5.782, s)
    for (let v of both) {
      trim.box(x + v * 5.978, mid, edge + s * 0.139, 0.125, 6.16, 0.173, roof, 14)
      trim.box(x, mid + v * 2.977, edge + s * 0.156, 11.987, 0.135, 0.199, roof, 14)
      const dx = x + v * 3.556
      trim.beam([dx, eave - 0.202, edge], [dx, eave + 0.13, edge + s * 0.684], 0.082, steel, 14)
      trim.box(dx, eave + 0.07, edge + s * 0.693, 0.617, 0.159, 0.274, coal, 14)
      trim.box(dx, eave, edge + s * 0.683, 0.506, 0.107, 0.24, lamp, 68)
    }
    // Inspection gallery and what remains of the original fire escape.
    const gallery = mid - 3.574
    if (gallery > 8.463) {
      const v = edge + s * 0.742
      plate(trim, x, gallery, v, 11.451, 1.411, steel, iron)
      rail(trim, x - 5.691, x + 5.691, gallery, edge + s * 1.387, steel)
      for (let i = -2; i <= 2; i++) {
        let a = x + i * 2.608
        trim.beam([a, gallery - 1.069, edge], [a, gallery, edge + s * 1.342], 0.103, graphite, 14)
      }
      for (let a = -1; a <= 1; a++)
        if (h > 25.61) aperture(trim, x + a * 3.828, gallery - 1.456, edge, 2.044, 1.216, 3, s, rim)
    }
    if (gallery > 13.65) {
      // Stencilled address and the grain inspector's mezzanine.
      const window = gallery - 2.131
      const lower = (window + 9.319) * 0.5
      const [left, right] = townCode({ i: b.sector >> 7, j: (b.sector & 127) - 32 })
      const first = roots[left].length + 2,
        second = ends[right - 64].length + 2
      const span = 10.82 / (first + second)
      trim.box(x, lower, edge + s * 0.079, 11.346, 1.904, 0.159, white, 51)
      for (let v of both) trim.box(x, lower + v * 0.887, edge + s * 0.165, 11.368, 0.064, 0.072, rim, 51)
      imprint(
        ink,
        left + 28,
        x - s * second * span * 0.5,
        lower,
        edge + s * 0.169,
        first * span,
        1.717,
        s,
        2,
      )
      imprint(
        ink,
        right + 28,
        x + s * first * span * 0.5,
        lower,
        edge + s * 0.169,
        second * span,
        1.717,
        s,
        2,
      )
      if (gallery > 18)
        for (let dir of both) {
          aperture(trim, x + dir * 2.87, (lower + 9.16) * 0.5, edge, 4.091, 1.435, 6, s, white, 0x1b282c)
        }
    }
    // Ground-floor exit at the rear, high clerestory and wall downspouts.
    if (s < 0) {
      platform(trim, b, -1, x, 2.927, 1.159)
      trim.box(x, 1.958, edge, 2.315, 2.671, 0.334, rim, 9)
      trim.box(x, 3.373, edge - 0.211, 2.858, 0.186, 0.708, steel, 14)
      trim.box(x, 3.312, edge - 0.461, 1.12, 0.104, 0.125, lamp, 68)
      imprint(ink, 13, x, 2.254, edge - 0.184, 1.147, 0.582, -1, 1)
      for (let u of both) aperture(trim, x + u * 3.755, 3.491, edge, 2.637, 1.681, 4, -1, rim)
    }
    for (let u of both) {
      const a = x + u * (w * 0.5 + 0.179),
        v = edge - 0.371 * s
      trim.tube(a, low, v, 0.109, h - low - 0.276, pipe, 14, 10)
      for (let y = 1.751; y < h - 0.579; y += 3.241) detail.box(a, y, v, 0.298, 0.064, 0.284, graphite, 14)
      trim.beam([a, h - 0.316, v], [a + 0.139 * u, h - 0.035, v], 0.177, zinc, 14)
    }
  }
  // A shaft to the side of the headhouse carries the empty buckets
  // back below deck. The hoppers are independent of the roofline.
  const side = x > 0 ? 1 : -1
  const end = x + side * w * 0.5
  for (let k of [0, 1]) {
    const zz = z + 1.077 - k * 2.117
    trim.box(
      end + side * 0.54,
      (h + low - 1.862) * 0.5,
      zz,
      0.891,
      h - low - 1.862,
      1.277,
      k ? steel : rim,
      9,
    )
    for (let y = 1.817; y < h - 2.778; y += 3.223) {
      trim.box(end + side * 0.527, y, zz, 1.181, 0.132, 1.534, graphite, 14)
      detail.box(end + side * 1.039, y, zz, 0.082, 0.178, 1.164, pipe, 14)
    }
    trim.beam([end + side * 0.522, h - 1.988, zz], [end - side * 0.247, h - 1.263, zz], 0.894, steel, 9)
  }
  trim.box(end + 0.63 * side, 3.514, z, 1.933, 0.192, 5.84, graphite, 14)
  for (let v of both) {
    const zz = z + v * 2.872
    trim.box(end + 0.715 * side, 4.572, zz, 1.928, 0.061, 0.064, yellow, 14)
    trim.beam([end, 2.04, zz], [end + 1.461 * side, 3.523, zz], 0.147, iron, 14)
  }
  for (let k = -2; k <= 2; k++)
    trim.box(end + 1.612 * side, 4.072, z + k * 1.429, 0.058, 1.04, 0.058, yellow, 14)
  for (let y of [4.575, 4.084]) trim.box(end + 1.616 * side, y, z, 0.061, 0.057, 5.776, yellow, 14)
  trim.block(end + side * 0.522, (h + low - 1.6) * 0.5, z, 1.037, h - low - 1.6, 3.442)
  // Exhaust stacks, rain hoods and roof beacon.
  for (let s of both) {
    const dx = x + s * 4.257
    trim.tube(dx, h + 0.491, z - 0.836, 0.374, 3.341, steel, 9, 14)
    trim.tube(dx, h + 3.192, z - 0.836, 0.487, 0.683, roof, 9, 14)
    trim.tube(dx, h + 3.872, z - 0.836, 0.588, 0.298, zinc, 14, 14, 0.146)
  }
  const pole = x + 1.762
  trim.tube(pole, h + 2.998, z, 0.043, 2.662, graphite, 14, 7)
  trim.tube(pole, h + 5.544, z, 0.142, 0.249, 0xe1340e, 7, 10)
}

// Three lanes of overhead spouting. A steel catwalk crosses from
// the bucket leg to the distributing hoppers.
function gallery(B, b, g, trim) {
  const { house, bins, side } = g
  const left = bins[0].x,
    mid = house.x
  const high = house.h - 0.917
  const concrete = !!(b.seed & 128)
  const h = bins[0].h + (concrete ? 2.05 : 3.016)
  const z = -5.762
  const back = mid - 5.471 * side
  const x = (back + left) / 2
  const span = abs(back - left)
  B.box(x, h, z, span, 0.39, 1.635, graphite, 14)
  for (let q of bins) {
    const pt = [left, q.h + (concrete ? 0.976 : 2.057), q.z]
    B.beam(pt, [mid, high, q.z * 0.721 - 3.445], 0.538, pipe, 9)
    if (!trim) continue
    trim.box(left, pt[1] + 0.429, q.z, 1.293, 1.139, 1.508, steel, 9)
    for (let u of both) {
      const a = left + 0.536 * u
      trim.box(a, (h + pt[1]) * 0.5, q.z, 0.104, max(0.2, h - pt[1]), 0.186, coal, 14)
      const end = [a, pt[1] + 0.824, q.z + 0.123 * u]
      const from = [mid, high + 0.289 * u, q.z * 0.721 - 2.346]
      trim.beam(from, end, 0.227, iron, 14)
      for (let j = 1; j < 11; j++) {
        const at = (t) => from.map((v, k) => v + (end[k] - v) * t)
        trim.beam(at(j / 11), at((j + 0.084) / 11), 0.291, graphite, 14)
      }
    }
  }
  if (!trim) return
  const length = 11.524
  trim.box(left, h, 0, 1.719, 0.391, length + 1.725, graphite, 14)
  for (let s of both) {
    const edge = z + s * 0.788
    rail(trim, left - side * 0.816, back, h + 0.175, edge, yellow, 1.967)
    for (let r of [0.697, 1.227])
      trim.box(left - s * 0.786, h + r, 0, 0.046, 0.047, length + 1.582, yellow, 14)
    for (let j = 0; j <= 6; j++)
      trim.box(left - s * 0.786, h + 0.727, (j * length) / 6 + z, 0.057, 1.1, 0.058, yellow, 14)
    trim.box(left + s * 0.731, h - 0.938, 0, 0.086, 0.152, length, steel, 14)
    trim.box(x, h - 0.947, edge, span, 0.161, 0.096, steel, 14)
    for (let j = 0; j < 8; j++) {
      const up = j % 2
      const i = (y) => h - (y ? 0.216 : 0.902)
      trim.beam(
        [left + s * 0.737, i(up), z + (length * j) / 8],
        [left + s * 0.737, i(!up), z + (length * (j + 1)) / 8],
        0.089,
        steel,
        14,
      )
      trim.beam(
        [left + (span * side * j) / 8, i(up), edge],
        [left + (span * side * (j + 1)) / 8, i(!up), edge],
        0.099,
        steel,
        14,
      )
    }
  }
}
function roll(door, x, y, w, h, z, colour, open = 0) {
  const shade = 0x313b3b
  door.box(x, y + h * 0.5, z, w + 0.318, h + 0.114, 0.165, shade, 14)
  // Ribbed pressed-steel sectional shutter, gaskets between panels.
  const n = 8,
    d = (h - open) / n
  for (let j = 0; j < n; j++) {
    const u = y + open + (j + 0.5) * d
    door.box(x, u, z + 0.118, w, d - 0.026, 0.112, colour, 14)
    if (j === 4) {
      for (let k of [-1, 0, 1]) {
        const dx = x + k * w * 0.307
        door.box(dx, u, z + 0.181, 0.86, 0.308, 0.08, coal, 14)
        door.box(dx, u, z + 0.228, 0.78, 0.243, 0.044, 0x243642, 5)
      }
    } else
      for (let k of [-1, 1]) door.box(x, u + k * d * 0.175, z + 0.178, w - 0.168, 0.025, 0.029, zinc, 14)
  }
  for (let s of both) {
    door.box(x + s * (w * 0.5 + 0.076), y + h / 2, z + 0.117, 0.094, h, 0.157, graphite, 14)
    door.box(x + s * (w * 0.5 + 0.076), y + 0.485, z + 0.187, 0.121, 0.972, 0.103, yellow, 14)
    door.box(x + s * (w * 0.5 + 0.077), y + 0.946, z + 0.214, 0.133, 0.095, 0.121, coal, 14)
  }
  door.box(x, y + h + 0.075, z + 0.095, w + 0.527, 0.178, 0.397, graphite, 14)
}
function loading(B, b, g, level, ink, trim, detail, col) {
  const q = g.hall
  const { x, z, h, w, d } = q
  const [paint, rim, roof] = col
  const low = b.min - b.y
  const wall = b.seed & 64 ? 0x8a4934 : paint
  plinth(B, q, low, 1.029)
  B.box(x, (h + 1.029) * 0.5, z, w, h - 1.029, d, wall, b.seed & 64 ? 18 : 4)
  B.block(x, (h + low) * 0.5, z, w, h - low, d)
  gable(B, q, paint, 1.558, roof, level > 0)
  if (!level) return
  const edge = z + d / 2
  const curb = 0.626
  B.box(x, h - 0.931, edge + 0.941, w + 0.348, 0.197, 2.311, roof, 14)
  B.box(x, h - 1.037, edge + 2.094, w + 0.423, 0.196, 0.213, rim, 14)
  if (!trim) return
  platform(trim, b, 1, x, w - 0.173, 1.973)
  for (let s of both) {
    const lane = x + 7.133 * s
    trim.beam([lane, h - 2.392, edge], [lane, h - 1.098, edge + 1.714], 0.098, steel, 14)
    trim.beam([lane, h - 1.92, edge + 1.714], [lane - s * 0.785, h - 1.044, edge + 1.714], 0.093, steel, 14)
    const zz = edge + 1.96
    trim.box(x + s * 5.516, 0.532, zz, 3.421, 0.174, 0.125, yellow, 14)
    trim.box(x + s * 1.762, 0.532, zz, 2.583, 0.174, 0.124, yellow, 14)
    trim.tube(x + s * 7.133, curb, edge + 1.719, 0.079, h - curb - 0.967, iron, 14, 10)
    trim.tube(x + s * 7.133, curb, edge + 1.719, 0.112, 0.742, yellow, 14, 12)
    trim.column(x + s * 7.133, h * 0.5, edge + 1.719, 0.092, h - 0.748)
    trim.box(x + s * 3.241, h - 1.049, edge + 1.211, 1.794, 0.123, 0.281, pipe, 14)
    trim.box(x + s * 3.241, h - 1.109, edge + 1.211, 1.671, 0.067, 0.213, lamp, 68)
  }
  for (let i = 0; i < 2; i++) {
    const a = x - 4.727 + 5.321 * i
    const height = h - 2.216
    roll(trim, a, curb, 4.026, height, edge, 0x999a90)
    trim.box(a, h - 1.344, edge + 0.146, 1.446, 0.454, 0.189, steel, 14)
    imprint(ink, 17 + i, a, h - 1.344, edge + 0.253, 1.331, 0.401, 1, 1)
    for (let s of both) {
      trim.box(a + 1.491 * s, 0.329, edge + 1.996, 0.233, 0.494, 0.193, coal, 14)
      for (let q of [-1, 1])
        detail.box(a + 1.491 * s, 0.329 + 0.122 * q, edge + 2.114, 0.041, 0.041, 0.079, zinc, 14)
    }
  }
  const right = x + 5.173
  trim.box(right, curb + 1.22, edge + 0.078, 1.571, 2.471, 0.182, white, 51)
  trim.box(right, curb + 1.21, edge + 0.151, 1.346, 2.367, 0.182, rim, 4)
  aperture(detail, right, curb + 1.657, edge + 0.242, 0.793, 0.938, 2, 1, white)
  trim.box(right, curb + 1.086, edge + 0.286, 0.941, 0.053, 0.134, zinc, 14)
  trim.box(right, curb + 2.917, edge + 0.107, 1.386, 0.688, 0.153, graphite, 14)
  imprint(ink, 16, right, curb + 2.917, edge + 0.196, 1.274, 0.623, 1, 1)
  trim.box(right + 0.928, curb + 1.436, edge + 0.072, 0.472, 0.292, 0.118, white, 14)
  imprint(ink, 15, right + 0.928, curb + 1.436, edge + 0.15, 0.443, 0.239, 1, 1)
  // Fans in the gable turn independently. Keep their bearing centres solid.
  for (let i = -1; i <= 1; i++) {
    const a = x + 2.291 * i
    trim.box(a, h + 0.345, edge + 0.048, 1.089, 1.008, 0.239, steel, 14)
    ink.quad(
      [a - 0.471, h - 0.116, edge + 0.183],
      [a + 0.471, h - 0.116, edge + 0.183],
      [a + 0.471, h + 0.826, edge + 0.183],
      [a - 0.471, h + 0.826, edge + 0.183],
      white,
      5 + 0.227 * i,
    )
  }
  for (let s of both) {
    const ax = x + (s * w) / 2
    const z0 = edge - 2.077
    trim.box(ax, 3.688, z, 0.193, 1.791, 6.331, white, 14)
    trim.box(ax + 0.087 * s, 3.688, z, 0.149, 1.642, 6.176, 0x354445, 5)
    trim.box(ax + 0.167 * s, 3.688, z, 0.04, 0.062, 6.23, graphite, 14)
    for (let r = 0; r < 12; r++)
      trim.box(ax + 0.176 * s, 3.688, z + (r - 5.5) * 0.512, 0.037, 1.734, 0.046, graphite, 14)
    trim.box(ax + 0.153 * s, 1.457, z0, 0.391, 1.39, 1.175, pipe, 14)
    trim.box(ax + 0.179 * s, 2.504, z0, 0.212, 1.91, 0.187, steel, 14)
    for (let r = 0; r < 11; r++)
      detail.box(ax + s * 0.362, 1.768 - r * 0.042, z0, 0.034, 0.019, 0.434, coal, 14)
    trim.block(ax + s * 0.148, 1.485, z0 - 0.02, 0.418, 1.732, 1.172)
  }
}
function sacks(B, ink, x, y, z, seed, base) {
  // Oak skids with a stack of jute sacks, pinched at the ends.
  const arr = rng(seed)
  for (let u of [-0.515, 0, 0.515])
    for (let v of [-0.342, 0, 0.342])
      B.beam([x + u, y + 0.014, z + v], [x + u, y + 0.156, z + v], 0.127, 0x654831, 51)
  for (let u of [-0.524, 0, 0.524]) B.box(x + u, y + 0.024, z, 0.139, 0.046, 0.894, 0x916636, 51)
  for (let j = -3; j <= 3; j++) B.box(x + 0.183 * j, y + 0.172, z, 0.152, 0.049, 0.887, 0xa57c4f, 51)
  const height = 2 + (seed % 4)
  for (let j = 0; j < height; j++) {
    const w = 1.128 + 0.068 * arr(),
      depth = 0.782 + 0.033 * arr()
    let px = x + 0.135 * (arr() - 0.5),
      pz = z + 0.117 * (arr() - 0.5)
    let bottom = y + 0.173 + j * 0.233
    let top = bottom + 0.28
    const corner = [
      [-0.317, 0.501],
      [0.317, 0.501],
      [0.448, 0.47],
      [0.498, 0.291],
      [0.524, 0.057],
      [0.501, -0.332],
      [0.386, -0.463],
      [-0.27, -0.479],
      [-0.463, -0.439],
      [-0.517, -0.278],
      [-0.526, 0.219],
      [-0.451, 0.462],
    ]
    const tone = j % 3 === 1 ? 0xb6905e : 0xc0a580
    const pt = (r, h, f) =>
      corner.map(([u, v]) => {
        const phase = arr() - 0.5
        return [
          [px + r * w * u, h + 0.041 * phase, pz + r * depth * v],
          [u * u * u * 7, f, v * v * v * 7],
        ]
      })
    let nodes = [
      pt(0.763, bottom, -1.95),
      pt(0.976, bottom + 0.073, -0.383),
      pt(1.033, bottom + 0.142, 0),
      pt(0.949, bottom + 0.24, 0.491),
      pt(0.706, top, 2.01),
    ]
    for (let k = 0; k < corner.length; k++) {
      const end = (k + 1) % corner.length
      for (let m = 0; m < 4; m++) {
        let [a, A] = nodes[m][k],
          [b, D] = nodes[m][end]
        let [c, F] = nodes[m + 1][end],
          [d, G] = nodes[m + 1][k]
        B.quad(a, b, c, d, tone, 13, 0.351, 0.079, 0.711 + 0.087 * m)
        B.soften(A, D, F, G)
      }
      const [a, A] = nodes[4][k],
        [b, D] = nodes[4][end]
      B.quad(a, b, [px, top + 0.022, pz], [px, top + 0.022, pz], tone, 13, 0.276, 0.362)
      B.soften(A, D, [0, 1, 0], [0, 1, 0])
    }
    const k = -0.15 + (j % 2) * 0.277
    imprint(ink, 26 + (j & 1), px + k, bottom + 0.15, pz + 0.524 * depth, 0.359, 0.146, 1, 1)
  }
  B.block(x, y + 0.079 + height * 0.119, z, 1.269, 0.18 + height * 0.243, 0.867)
  if (base != null) {
    // Make room for a pallet jack instead of balancing the load
    // in mid-air when this side of the building is downhill.
    B.box(x, (y + base) * 0.5, z, 1.447, y - base, 1.087, cement, 64)
    B.block(x, (y + base) * 0.5, z, 1.447, y - base, 1.087)
  }
}
export function raiseMill(B, b, level, yards, paper) {
  const { house, hall, bins, brand } = elevator(b)
  const col = colours[(b.seed >> 3) & 7]
  const g = elevator(b)
  const trim = level === 2 ? new Batch(true) : null
  const detail = level === 2 ? new Batch(true) : null
  for (let m of [B, trim, detail, paper]) if (m) place(m, b)
  if (B.overview) {
    for (let t of g.parts) {
      const x = b.x + b.a * t.x,
        z = b.z + b.a * t.z
      const h = b.y + t.h + (t.r ? 1.59 : t === house ? 2.131 : 0.875) - b.min
      B.overview.mass(
        x,
        b.min,
        z,
        t.r ? t.r * 1.85 : t.w,
        h,
        t.r ? t.r * 1.85 : t.d,
        t.r ? zinc : col[0],
        t.r ? steel : col[2],
        2,
        b.seed,
        b.a,
        b.b,
      )
    }
  }
  headhouse(B, b, house, level, paper, trim, detail, col, brand)
  loading(B, b, g, level, paper, trim, detail, col)
  for (const q of bins) store(B, b, q, level, paper, trim, detail, col[2])
  if (level) gallery(B, b, g, trim)
  if (!trim) return
  sacks(detail, paper, hall.x + 3.558, 0.639, 10.994, b.seed)
  sacks(detail, paper, hall.x - 2.082, 0.639, 10.87, b.seed + 5)
  for (let j = 0; j < 2; j++) {
    const x = house.x + g.side * 8.797,
      z = -8.479 + j * 1.561
    const y = ground(b.x + x * b.a, b.z + z * b.a) - b.y
    sacks(detail, paper, x, y + 0.186, z, b.seed + 3 - j, b.min - b.y)
  }
  yards.push([trim.build(), null, 'millYard'], [detail.build(), null, 'millDetail'])
}

export function townGate(p, sign) {
  const x = p.mx + (p.half + 35.45) * sign,
    z = p.z - 8.53 * sign
  const y = ground(x, z)
  return { x, y, z, a: 0, b: sign }
}
export function nameBoards(B, p, ink) {
  const [root, end] = townCode(p)
  let length = (i) => 1.1 + 0.132 * (i < 64 ? roots[i].length : ends[i - 64].length)
  const w = length(root),
    d = length(end),
    scale = 4.316 / (w + d)
  for (let sign of both) {
    const base = townGate(p, sign)
    place(B, base)
    place(ink, base)
    for (let s of both) {
      B.box(s * 2.077, 0.941, 0, 0.226, 3.473, 0.221, 0x564532, 50)
      B.box(s * 2.077, 0.031, 0, 0.368, 1.248, 0.362, cement, 64)
      B.block(s * 2.077, 0.869, 0, 0.237, 3.23, 0.236)
    }
    B.box(0, 2.04, 0, 4.469, 0.971, 0.252, 0x123d3f, 51)
    B.block(0, 2.04, 0, 4.475, 0.984, 0.269)
    B.box(0, 2.853, 0, 1.848, 0.838, 0.229, 0x123d3f, 51)
    for (let s of both) {
      B.box(0, 2.04 + s * 0.476, 0, 4.686, 0.087, 0.292, white, 51)
      B.box(s * 2.264, 2.04, 0, 0.072, 0.993, 0.291, white, 51)
      imprint(ink, s > 0 ? 22 : 23, 0, 2.864, 0.127 * s, 1.773, 0.782, s, 2)
      imprint(ink, 28 + root, -s * d * 0.5 * scale, 2.04, 0.141 * s, w * scale, 0.86, s, 2)
      imprint(ink, 28 + end, s * w * 0.5 * scale, 2.04, 0.141 * s, d * scale, 0.86, s, 2)
      for (let j of both) B.box(j * 2.202, 2.04 + 0.362 * s, 0.146, 0.035, 0.036, 0.028, bronze, 14)
    }
    B.box(0, 3.297, 0, 1.981, 0.119, 0.377, 0x5e3123, 14)
  }
}
