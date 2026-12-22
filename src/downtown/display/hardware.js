// Equipment in the shop windows is assembled at retail scale. A road
// frame has a driven rear hub and a pair of dropped bars. The step-in
// frame gains mudguards, an upright stem, rear carrier and wicker crate.
import { ink, ivory, steel, ash, oak, gilt, black, silver, shadow, paper, pair } from './kit.js'
const { sin, cos, PI, abs } = Math
const tau = 2 * PI
const tyre = 0x1c1c1f,
  red = 0xb63627,
  yellow = 0xd48e1d
function hoop(S, x, y, z, r, alloy = false) {
  const n = alloy ? 24 : 28
  const rubber = r * (alloy ? 0.274 : 0.107)
  const inner = r - rubber
  const reach = alloy ? 0.102 : 0.026
  for (let i = 0; i < n; i++) {
    const p = (i * tau) / n,
      q = p + tau / n
    const at = (a, w, v) => [x + w * cos(a), y + w * sin(a), z + v]
    const shade = 0.769 + 0.31 * sin(p)
    const a = at(p, r, reach * 0.692),
      b = at(q, r, reach * 0.692)
    const c = at(q, inner, reach),
      d = at(p, inner, reach)
    S.quad(a, b, c, d, tyre, 14, 0.078, rubber, shade + 0.124)
    S.quad(at(p, r, -reach * 0.81), at(q, r, -reach * 0.81), b, a, tyre, 14, 0.085, reach * 1.73, shade)
    S.quad(
      d,
      c,
      at(q, inner * 0.947, reach * 0.77),
      at(p, inner * 0.947, reach * 0.77),
      silver,
      14,
      0.073,
      0.021,
      0.828 + 0.152 * sin(2 * p),
    )
    if (alloy) {
      S.quad(
        at(p, inner * 0.927, -reach * 0.73),
        at(p, inner * 0.947, reach * 0.77),
        at(q, inner * 0.947, reach * 0.77),
        at(q, inner * 0.927, -reach * 0.73),
        ink,
        14,
        0.11,
        0.1,
        0.681 - 0.153 * sin(p),
      )
      const groove = at(p, r + 0.008, 0)
      S.bar(
        a[0] * 0.87 + groove[0] * 0.13,
        a[1] * 0.87 + groove[1] * 0.13,
        d[0] * 0.552 + a[0] * 0.448,
        d[1] * 0.552 + a[1] * 0.448,
        z + reach + 0.001,
        0.013,
        black,
      )
    } else {
      S.bar(
        x + 0.036 * cos(p + (i & 1 ? 1.78 : -1.78)),
        y + 0.036 * sin(p + (i & 1 ? 1.78 : -1.78)),
        c[0],
        c[1],
        z + (i % 2 ? 0.012 : -0.012),
        0.007,
        i % 2 ? steel : silver,
      )
    }
  }
  if (alloy) {
    S.disc(x, y, z - reach * 0.79, inner, ink, 14, n)
    const count = [5, 7, 8, 10][S.frame]
    for (let i = 0; i < count; i++) {
      const a = ((i + 0.2) * tau) / count
      const p = (l, s, d) => [x + inner * l * cos(a - s), y + inner * l * sin(a - s), z + reach * d]
      S.quad(
        p(0.234, -0.239, 0.684),
        p(0.947, -0.143, 0.713),
        p(0.947, 0.049, 0.81),
        p(0.234, 0.158, 0.81),
        silver,
        14,
        0.217,
        0.246,
      )
      S.quad(
        p(0.234, 0.158, 0.81),
        p(0.947, 0.049, 0.81),
        p(0.947, 0.13, 0.226),
        p(0.234, 0.248, 0.367),
        steel,
        14,
        0.221,
        0.119,
      )
    }
    S.disc(x, y, z + reach * 0.85, 0.31 * inner, steel, 14, 14)
    for (let i = 0; i < 5; i++)
      S.disc(
        x + inner * 0.227 * cos((i * tau) / 5),
        y + inner * 0.227 * sin((i * tau) / 5),
        z + reach * 0.955,
        0.015,
        black,
        14,
        6,
      )
  }
  S.disc(x, y, z + reach, 0.042, alloy ? ink : steel, 14, 9)
  S.disc(x, y, z + reach + 0.009, 0.018, gilt, 14, 7)
}
function roadster(S, city, travel) {
  const deck = 0.226 + 0.126 * S.r()
  const y = deck + 0.345
  const paint = city ? (travel ? red : S.back) : travel ? yellow : S.paint
  const trim = S.frame === 0 ? gilt : silver
  S.table(0, deck, 1.84, 0.123, 0.481)
  for (let k of pair) {
    hoop(S, k * 0.551, y, 0, 0.345)
    S.box(k * 0.551, deck + 0.032, 0.096, 0.151, 0.053, 0.052, ink, 14)
    S.box(k * 0.551, deck + 0.032, -0.096, 0.151, 0.053, 0.052, ink, 14)
    S.box(k * 0.656, deck * 0.5, -0.076, 0.046, deck, 0.311, S.trim, 14)
    if (city || travel)
      S.arc(k * 0.551, y, 0.043, 0.371, 0.371, 0.021, city ? paint : steel, 14, 0.037, PI * 0.864)
  }
  const bar = (a, b, width, tone, depth = 0.028) =>
    S.beam([a[0], y + a[1], depth], [b[0], y + b[1], depth], width, tone, 14)
  const rear = [-0.551, 0],
    front = [0.551, 0],
    lower = [-0.073, -0.048],
    head = [0.326, 0.548],
    nose = [0.356, 0.423],
    stem = [-0.203, 0.483],
    post = [-0.249, 0.681]
  bar(rear, stem, 0.023, paint)
  bar(rear, lower, 0.023, paint)
  bar(lower, stem, 0.041, paint)
  bar(stem, post, 0.024, trim)
  bar(head, nose, 0.062, paint)
  bar(head, city ? [-0.114, 0.101] : stem, 0.038, paint)
  bar(lower, nose, 0.052, paint)
  bar(nose, front, 0.033, paint, 0.058)
  bar(nose, front, 0.033, paint, -0.058)
  bar([0.184, 0.234], [0.271, 0.332], 0.053, ivory)
  bar([0.156, 0.199], [0.172, 0.218], 0.053, red)
  const chin = city ? [0.286, 0.731] : [0.304, 0.652]
  const joint = city ? [0.211, 0.809] : [0.401, 0.679]
  bar(head, chin, 0.032, trim)
  bar(chin, joint, 0.027, trim)
  for (let k of pair) {
    S.beam([joint[0], y + joint[1], 0], [joint[0], y + joint[1], 0.194 * k], 0.026, trim, 14)
    const v = 0.194 * k
    if (city) bar(joint, [0.067, 0.795], 0.034, oak, v)
    else {
      S.arc(joint[0], y + joint[1] - 0.087, v, 0.091, 0.092, 0.027, black, 8, -PI * 0.5, PI)
      bar([0.305, 0.518], [0.411, 0.518], 0.026, black, v)
    }
  }
  S.lip(-0.249, y + 0.684, 0.087, 0.233, 0.054, 0.174, city ? oak : ink)
  S.beam([-0.366, y + 0.691, -0.074], [-0.366, y + 0.696, 0.079], 0.063, city ? oak : ink)
  S.beam([-0.209, y + 0.664, 0.0], [-0.079, y + 0.659, 0.0], 0.048, city ? oak : ink)
  S.disc(lower[0], y + lower[1], 0.068, 0.097, steel, 14, 13)
  S.arc(lower[0], y + lower[1], 0.082, 0.101, 0.101, 0.019, black, 16)
  S.bar(-0.561, y + 0.04, -0.081, y + 0.041, 0.073, 0.012, black)
  S.bar(-0.561, y - 0.04, -0.054, y - 0.141, 0.073, 0.013, black)
  bar(lower, [0.005, -0.216], 0.023, silver, 0.108)
  S.box(0.013, y - 0.213, 0.132, 0.109, 0.032, 0.123, black, 14)
  if (city) {
    S.box(0.554, y + 0.537, 0.0, 0.324, 0.228, 0.324, ash, 51)
    for (let i = 0; i < 6; i++) S.face(0.554, y + 0.461 + i * 0.029, 0.167, 0.306, 0.011, oak)
    S.lip(0.554, y + 0.675, 0.187, 0.369, 0.038, 0.367, shadow)
    bar([0.392, 0.446], [0.422, 0.583], 0.029, steel)
  }
  if (city || travel) {
    S.table(-0.544, y + 0.439, 0.441, 0.029, 0.257, 0.003, steel)
    bar(rear, [-0.736, 0.412], 0.019, steel, 0.068)
    bar(rear, [-0.37, 0.427], 0.018, steel, 0.068)
    S.lip(-0.779, y + 0.405, 0.077, 0.057, 0.073, 0.123, red)
    if (travel) {
      S.lip(-0.584, y + 0.224, 0.203, 0.328, 0.369, 0.131, S.colour, 55)
      S.lip(-0.584, y + 0.37, 0.221, 0.354, 0.101, 0.131, oak, 51)
      S.face(-0.584, y + 0.325, 0.229, 0.077, 0.089, gilt)
    }
  }
  S.ticket(0.721, deck, 0.21, S.key, 140, 658)
}
function spanners(S, x, y, z, w, paint = false) {
  const n = 7
  S.lip(x, y + 0.659, z, w, 1.379, 0.07, S.back, paint ? 51 : 9)
  S.lip(x, y + 1.322, z + 0.046, w + 0.017, 0.084, 0.132, ash, 51)
  S.lip(x, y + 0.036, z + 0.051, w + 0.017, 0.073, 0.132, ash, 51)
  for (let k = 0; k < n; k++) {
    const u = x + ((k + 0.5) / n - 0.5) * w * 0.894
    const a = 0.962 - 0.065 * k
    if (paint) {
      const b = y + 0.136 + (0.1 + 0.144 * S.r())
      const col = paper[(S.frame + 3 * k) % 16]
      S.lip(u, b + 0.264, z + 0.106, 0.058, 0.589, 0.061, col, 51)
      S.lip(u, b + 0.598, z + 0.109, 0.093 + 0.041 * (k % 2), 0.142, 0.067, silver)
      S.lip(u, b + 0.766, z + 0.124, 0.099 + 0.034 * (k % 2), 0.198, 0.071, k % 3 === 1 ? shadow : ash, 57)
      S.face(u, b + 0.853, z + 0.131, 0.084 + 0.031 * (k % 2), 0.043, col)
    } else {
      S.lip(u, y + 1.154 - a * 0.5, z + 0.114, 0.051, a, 0.046, k % 2 ? steel : silver)
      S.face(u, y + 0.743, z + 0.127, 0.028, 0.249, ink)
      S.arc(u, y + 1.164, z + 0.133, 0.081, 0.082, 0.043, silver, 11, 1.803, 4.779)
      S.arc(u, y + 1.171 - a, z + 0.131, 0.062, 0.06, 0.028, silver, 10)
      S.lip(u, y + 1.172, z + 0.188, 0.03, 0.023, 0.194, gilt)
    }
  }
}
function lube(S, u, y, z, k) {
  const w = 0.241 + 0.035 * ((k >> 2) & 1)
  const h = 0.319 + 0.033 * ((k + S.variant) & 1) + 0.019 * (k & 1)
  const drab = [ink, 0xd08629, 0x8c3d31, 0x324348, 0x5d644a]
  const col = drab[((k >> 1) + 15 + S.variant) % 5]
  S.lip(u, y + h * 0.5, z + 0.094, w, h, 0.183, col)
  S.lip(u, y + h - 0.003, z + 0.101, w + 0.011, 0.017, 0.197, silver)
  S.lip(u, y + 0.013, z + 0.105, w + 0.014, 0.015, 0.207, steel)
  S.tube(u - w * 0.267, y + h, z, 0.031, 0.032, ink, 14, 7)
  S.lip(u + 0.046, y + h + 0.043, z + 0.021, 0.087, 0.017, 0.034, silver)
  for (let i of pair) S.lip(u + 0.046 + 0.037 * i, y + h + 0.024, z + 0.021, 0.015, 0.045, 0.034, silver)
  S.disc(u, y + h * 0.55, z + 0.106, w * 0.389, gilt, 14, 10, w * 0.46)
  S.face(u, y + h * 0.55, z + 0.11, w * 0.842, h * 0.28, ivory, 914)
  S.text(u, y + h * 0.55, z + 0.117, w * 0.687, h * 0.122, 'AXLE', ivory, 918, 2)
  S.text(
    u,
    y + h * 0.205,
    z + 0.113,
    w * 0.716,
    h * 0.069,
    ['10W40', '5W30', 'SAE 30', '0W30'][k & 3],
    col,
    916,
    1,
  )
  S.face(u, y + h * 0.895, z + 0.11, w * 0.72, h * 0.029, ivory)
}
function engine(S, level, offset, finish) {
  // A raised sump, the cylinder block, separated exhaust primaries
  // and four ram tubes seated in the twin-cam cover.
  const angle = offset > 0 ? -1 : 1
  const x = offset
  S.lip(x, level + 0.137, 0.072, 0.768, 0.246, 0.343, 0x686868, 9)
  S.lip(x, level + 0.222, 0.101, 1.019, 0.047, 0.367, shadow)
  S.lip(x, level + 0.445, 0.073, 1.033, 0.417, 0.297, steel, 9)
  S.lip(x, level + 0.65, 0.13, 1.096, 0.067, 0.39, black)
  S.lip(x, level + 0.706, 0.111, 1.123, 0.067, 0.371, silver)
  S.lip(x, level + 0.805, 0.124, 1.058, 0.142, 0.337, finish)
  S.lip(x, level + 0.881, 0.101, 1.021, 0.036, 0.369, finish)
  S.stencil(x, level + 0.802, 0.135, 0.566, 0.076, 'TWIN CAM', ink, 916)
  for (let d of pair) {
    S.lip(x + d * 0.483, level + 0.121, 0.074, 0.041, 0.266, 0.248, black)
    S.lip(x + d * 0.433, level + 0.801, 0.142, 0.046, 0.151, 0.038, steel)
    S.disc(x + d * 0.431, level + 0.835, 0.15, 0.013, silver, 14, 6)
  }
  for (let j = 0; j < 4; j++) {
    const dx = (j - 1.5) * 0.232,
      a = x + dx
    S.lip(a, level + 0.544, 0.086, 0.205, 0.133, 0.046, black)
    S.disc(a, level + 0.532, 0.107, 0.077, gilt, 14, 10)
    const p = [a, level + 0.532, 0.137],
      q = [a, level + 0.493, 0.228],
      t = [a - dx * 0.14, level + 0.335, 0.255],
      r = [a - dx * 0.73, level + 0.18, 0.248]
    for (let [a, b] of [
      [p, q],
      [q, t],
      [t, r],
    ])
      S.beam(a, b, 0.071, angle < 0 ? 0x8c623e : 0x986443, 14)
    S.beam([a, level + 0.527, 0.19], [a - dx * 0.13, level + 0.36, 0.233], 0.071, 0xbb8156, 14)
    S.lathe(
      a,
      level + 0.881,
      -0.014,
      0.084,
      0.176,
      [
        [0, 0.951, black],
        [0.174, 0.943],
        [0.231, 0.57],
        [0.65, 0.57],
        [0.91, 1, gilt],
        [1, 0.948, ink],
        [1, 0.715, black],
        [0.71, 0.427],
      ],
      silver,
      14,
      8,
    )
  }
  S.lip(x, level + 0.167, 0.304, 0.291, 0.113, 0.108, 0x6c5949)
  for (let j = 0; j < 3; j++) {
    const x0 = x + angle * 0.589,
      y = level + 0.216 + 0.239 * j
    S.lip(x0, y, 0.089, 0.211, 0.221, 0.19, black, 9)
    S.disc(x0, y, 0.112, 0.125, ink, 14, 13)
    S.disc(x0, y, 0.121, 0.093, steel, 14, 13, 0.093, -0.014)
    S.disc(x0, y, 0.128, 0.041, black, 14, 7)
  }
  for (let sign of pair) S.face(x + angle * 0.589 + sign * 0.116, level + 0.464, 0.119, 0.019, 0.48, black)
  S.ticket(x - angle * 0.633, level, 0.189, S.key, 400, 1400)
}
function drum(S, x, y, z, r, paint, k) {
  const tin = paper[k & 15]
  S.tube(x, y, z, r, 2.138 * r, paint ? tin : steel, 14, 10)
  S.tube(x, y + 2.074 * r, z, r + 0.017, 0.041, silver, 14, 10)
  S.lip(x, y + r, z + r + 0.007, r * 0.863, r * 1.089, 0.038, ivory)
  S.face(x, y + 1.312 * r, z + r + 0.018, r * 0.719, 0.031, tin)
  S.face(x, y + 0.962 * r, z + r + 0.019, r * 0.487, 0.022, black)
}
function trolley(S) {
  const base = S.paint
  for (const k of pair) S.disc(k * 0.431, 0.117, 0.09, 0.109, ink, 14, 12)
  S.lip(0, 0.672, 0.164, 1.247, 0.884, 0.372, base)
  S.lip(0, 1.149, 0.189, 1.376, 0.094, 0.417, black)
  S.lip(0, 0.228, 0.191, 1.319, 0.088, 0.403, black)
  for (let i = 0; i < 5; i++) {
    const y = 0.347 + 0.163 * i
    S.lip(0, y, 0.203, 1.141, 0.144, 0.078, black)
    S.lip(0, y, 0.218, 1.12, 0.131, 0.069, base)
    S.lip(0, y + 0.033, 0.247, 0.874, 0.048, 0.041, silver)
  }
  const n = 4
  for (let j = 0; j < n; j++) lube(S, (j - 1.5) * 0.317, 1.192, 0, S.key + j)
}
export function machine(S) {
  const { genre } = S.card
  const k = S.variant
  if (genre === 'bikes' && k !== 1 && k !== 4 && k !== 6) {
    roadster(S, k === 3 || k === 5, k === 2 || k === 5)
    return
  }
  if ((genre === 'motors' && k === 6) || (genre === 'tools' && k % 3 === 1)) {
    trolley(S)
    return
  }
  if (
    genre === 'tools' ||
    genre === 'paint' ||
    (genre === 'bikes' && k === 1) ||
    (genre === 'motors' && k === 3)
  ) {
    const paint = genre === 'paint'
    const centre = k % 3 !== 0 || genre === 'motors'
    if (paint && k === 2) {
      for (let sign of pair)
        S.beam([sign * 0.392, 0.098, -0.195], [sign * 0.113, 1.953, -0.241], 0.042, ash, 51)
      S.plaque(0, 1.254, -0.082, 1.412, 1.077, 42 + ((S.key >>> 4) % 5))
      S.table(0, 0.682, 1.661, 0.059, 0.237, -0.111)
    } else if (centre) spanners(S, 0, 0.552, -0.206, 1.662, paint)
    if (!centre && paint) {
      for (let sign of pair) S.lip(0.744 * sign, 0.872, -0.166, 0.064, 1.714, 0.06, S.wood)
      S.table(0, 0.848, 1.647, 0.069, 0.466)
      for (let j = -1; j < 2; j++) drum(S, 0.492 * j, 0.842, -0.023, 0.179, true, S.key + 3 * j)
    } else if (!centre) {
      for (let n = 0; n < 4; n++) {
        const a = (n - 1.5) * 0.443
        S.box(a, 1, -0.067, 0.081, 1.32 - abs(a) * 0.353, 0.092, oak, 51)
        S.lip(a, 1.612 - abs(a) * 0.162, 0.057, 0.376, 0.157, 0.184, n % 2 ? black : steel)
        S.lip(a, 0.569, 0.004, 0.106, 0.401, 0.141, n & 1 ? yellow : red)
      }
    }
    S.stand(0, 0.225)
    const bikes = genre === 'bikes'
    for (let sign of pair) {
      S.lip(sign * 0.627, centre ? 0.36 : 0.597, -0.224, 0.043, centre ? 0.738 : 1.217, 0.109, S.trim)
      S.lip(sign * 0.627, 0.06, 0.019, 0.075, 0.119, 0.349, ink)
    }
    if (!centre) S.lip(0, 1.166, -0.168, 1.693, 0.09, 0.116, S.trim)
    const names = bikes
      ? ['Velo', 'Clips', 'Chain', 'Patches', 'Grips']
      : ['Carbon', 'Grit', 'Rivets', 'Cutters', 'Hex']
    let side = k % 2 ? 1 : -1
    for (let j = -2; j <= 2; j++) {
      if (paint) drum(S, j * 0.334, 0.225, 0.07, 0.121 + 0.031 * ((j + k + 2) % 2), true, j + S.key)
      else {
        const index = (j + k + 3) % 5
        const colour = paper[((S.key >>> 1) + j * side) & 15]
        S.pack(
          j * 0.331,
          0.225,
          0.148 + 0.035 * S.r(),
          0.249 + S.r() * 0.046,
          0.193 + 0.126 * S.r(),
          0.177,
          colour,
          names[index],
          String(101 + (j + 2) * 25 + k),
          index,
        )
      }
    }
    return
  }
  const series = genre === 'motors'
  const size = 0.443 + 0.116 * S.r()
  const level = 0.68
  for (const d of pair) S.box(0.601 * d, 0.543, -0.208, 0.043, 1.106, 0.063, S.trim, 14)
  S.table(0, level, 1.641, 0.063, 0.534, 0, S.wood)
  S.stand(0, 0.127)
  if (series && (k === 1 || k === 5)) {
    engine(S, level, k === 1 ? 0.092 : -0.065, k === 1 ? red : S.paint)
  } else {
    if (series && k === 0) {
      for (let a of pair) hoop(S, a * 0.407, level + 0.376, -0.051, 0.376, true)
    } else {
      const flip = k === 4 || k === 6
      hoop(S, flip ? 0.217 : -0.209, level + size, -0.03, size, series)
      for (let a of pair)
        S.lip((flip ? 0.217 : -0.209) + a * 0.164, level + 0.026, 0.109, 0.088, 0.054, 0.214, ink)
      if (series) {
        const a = (flip ? -1 : 1) * 0.541
        S.pack(a, level, 0.019, 0.342, 0.384, 0.228, S.back, 'STUD', 'M12')
        S.pack(a, level + 0.384, 0.022, 0.328, 0.239, 0.218, shadow, 'NUTS', '16')
      }
    }
    if (!series) {
      let x = k === 6 ? -0.516 : -0.55
      S.lip(x, level + 0.398, 0.045, 0.054, 0.808, 0.109, ink)
      S.lip(x, level + 0.816, 0.061, 0.225, 0.065, 0.094, oak, 51)
      S.lip(x, level + 0.039, 0.074, 0.211, 0.069, 0.132, steel)
      S.arc(x, level + 0.437, 0.051, 0.085, 0.368, 0.016, black, 18)
    }
    S.ticket(k === 4 || k === 6 ? -0.638 : 0.663, level, 0.18, S.key, series ? 87 : 32, series ? 184 : 72)
  }
  for (let i = -2; i <= 2; i++) {
    if (series && k % 2 === 1) lube(S, i * 0.351, 0.127, 0, i + k)
    else if (series)
      S.pack(
        i * 0.349,
        0.127,
        0.181 + 0.021 * S.r(),
        0.241 + 0.063 * S.r(),
        0.274 + 0.082 * S.r(),
        0.234,
        i & 1 ? S.back : S.wood,
        ['Brake', 'Pads', 'Hub', 'Drive', 'Bolts'][i + 2],
        S.card.brand.split(' ')[0].toUpperCase(),
        i + 4,
      )
    else
      S.pack(
        i * 0.355,
        0.127,
        0.172 + 0.028 * S.r(),
        0.296,
        0.243 + S.r() * 0.112,
        0.277,
        i % 2 ? S.paint : S.back,
        ['Road', 'Trail', 'Sprint', 'Sport', 'Cross'][i + 2],
        '700C',
        i + 3,
      )
  }
}
