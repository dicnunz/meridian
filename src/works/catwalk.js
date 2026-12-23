// Riveted gangway built out from the two elevations of the existing
// harbour. A pair of timber bents carry the 12 panels. Independent rake
// cuts follow the curved stringers, including the slight cross shear.
import { M, tone, colour } from './material.js'
import { X, Y, Z, TAU, add, sub, mul, norm, plus, blend, pseudo } from './casting.js'
import { nut } from './fittings.js'
import { rim, bays, bridgePosts, bents, bearingWidth } from './pierWay.js'
const green = colour(M.bridge, 0x214344),
  iron = colour(M.iron, 0x29383a)
const teal = colour(M.green, 0x2a5453),
  slate = colour(M.iron, 0x50514b)
const worn = colour(M.teak, 0x926343),
  oak = colour(M.timber, 0x93775d)
const honey = colour(M.bronze, 0xb78a54),
  bright = colour(M.steel, 0xb3b1a4)
const band = colour(M.cream, 0xe1d1a9)
const sides = [-1, 1]
const panel = (t, side = 0, h = 0, u = 0) => rim(t / bays, side, h, u)

function deck(g) {
  const draw = pseudo(190907),
    n = 8 * bays
  for (let i = 0; i < n; i++) {
    const a = i ? i + 0.011 : i,
      b = i + 1 < n ? i + 0.989 : i + 1
    const h = 0.0017 * draw(),
      mid = (a + b) / 2
    const grain = draw(),
      end = draw()
    const wood = tone(oak, 0.853 + 0.201 * draw() + 0.032 * Math.cos(i * 0.621))
    // One top, four rolled arrises and four cut edges. Vary grain
    // offset independently of the wear so end joints never tile.
    function loop(t, v, r) {
      const point = (j, k) => rim(j / n, k, h + v, r)
      return [point(a + t, -1), point(a + t, 1), point(b - t, 1), point(b - t, -1)]
    }
    const top = loop(0.018, 0, 0.011),
      edge = loop(0, -0.004, 0.015),
      low = loop(0, -0.087, 0.015)
    const uv = [
      [grain, end],
      [grain + 1.675, end],
      [grain + 1.675, end + 0.223],
      [grain, end + 0.223],
    ]
    g.face(...top, wood, null, uv)
    for (let k = 0; k < 4; k++) {
      const j = (k + 1) % 4
      g.face(top[k], edge[k], edge[j], top[j], tone(wood, 1.048))
      g.face(edge[k], low[k], low[j], edge[j], tone(wood, 0.786))
    }
    g.face(low[3], low[2], low[1], low[0], tone(wood, 0.63))
    // Fixings pass through to the smaller timbers inside each edge.
    for (const side of sides) {
      const t = (mid + (i % 2 ? 0.147 : -0.147) + 0.07 * draw()) / n
      const p = rim(t, side, h, -0.214 - 0.009 * draw())
      g.rod(plus(p, Y, -0.0017), plus(p, Y, 0.0022), 0.0142, iron, 7, true)
      nut(g, plus(p, Y, 0.0021), Y, 0.009, tone(slate, 0.63 + 0.57 * draw()))
    }
  }
  for (const t of [0, bays]) {
    const pt = panel(t, 0.0, 0.007)
    g.box(...pt, 0.128, 0.015, t ? 2.696 : 2.517, slate)
    for (const s of sides) {
      g.box(...plus(plus(pt, X, s * 0.052), Y, 0.008), 0.016, 0.004, t ? 2.674 : 2.508, honey)
      for (let j = 1; j < 11; j++) nut(g, add(pt, [0, 0.008, j * s * 0.113]), Y, 0.011, iron)
    }
  }
}

function girder(g, side, y, v, w, h, mat) {
  // Following the curve with a continuous section avoids coincident
  // end faces and the opened corners of a series of turned boxes.
  const at = (j, a, b) => panel(j / 2, side, y + b * h * 0.5, v + a * w * 0.5 * side)
  const cross = (j) => [at(j, -1, 1), at(j, 1, 1), at(j, 1, -1), at(j, -1, -1)]
  let a = cross(0)
  for (let i = 1; i <= bays * 2; i++) {
    const b = cross(i)
    for (let k = 0; k < 4; k++) {
      const l = (k + 1) % 4
      g.face(a[k], a[l], b[l], b[k], mat)
    }
    a = b
  }
}
function bearing(g, j) {
  const p = panel(j)
  const cross = (h, w, d, m) => g.box(...plus(p, Y, h), w, d, bearingWidth, m, 3)
  cross(-0.282, 0.039, 0.324, green)
  cross(-0.436, 0.221, 0.027, iron)
  cross(-0.124, 0.221, 0.035, teal)
  for (const k of sides) {
    const foot = plus(p, Z, k * 1.119)
    const l = -5.271 - p[1]
    g.lathe(
      foot,
      Y,
      [
        [l, 0.219],
        [-3.16 - p[1], 0.202],
        [-2.764 - p[1], 0.197, M.mire],
        [-0.593, 0.194],
        [-0.575, 0.203, slate],
        [-0.475, 0.203, slate],
        [-0.468, 0.17, slate],
      ],
      tone(oak, 0.668),
      13,
    )
    g.box(...plus(foot, Y, -0.461), 0.456, 0.033, 0.433, iron)
    for (const s of sides) {
      const a = plus(foot, X, 0.185 * s)
      nut(g, plus(a, Y, -0.447), Y, 0.023, slate, true)
      g.girder(
        plus(foot, Y, -1.22),
        plus(panel(j + 0.632 * s, k, -0.264, -0.126), Z, -0.047 * k),
        0.107,
        0.083,
        green,
        Z,
      )
    }
    const low = plus(foot, Y, l < -2.83 ? -2.83 : l * 0.63)
    const dx = 0.041 * k
    g.girder(plus(low, X, dx), add(p, [dx, -0.481, -0.964 * k]), 0.066, 0.116, teal, X)
  }
}
function beneath(g) {
  for (let i = 0; i <= bays; i++) {
    if (bents.includes(i)) bearing(g, i)
    else g.box(...panel(i, 0, -0.198), 0.157, 0.179, 2.967, green, 3)
  }
  for (const s of sides) {
    girder(g, s, -0.151, -0.206, 0.099, 0.132, iron)
    girder(g, s, -0.231, 0.012, 0.045, 0.293, green)
    girder(g, s, -0.371, 0.012, 0.163, 0.032, iron)
    girder(g, s, -0.096, 0.012, 0.152, 0.022, teal)
    const cable = Array.from({ length: 25 }, (_, j) => panel(j * 0.5, s, -0.247, 0.112))
    g.sweep(cable, 0.043, colour(M.copper, 0x674d37), 10)
    for (let j = 0; j <= bays; j++) {
      const q = cable[j * 2]
      const axis = norm(sub(cable[Math.min(24, j * 2 + 1)], cable[Math.max(0, j * 2 - 1)]))
      g.box(...plus(q, Z, -s * 0.058), 0.063, 0.132, 0.058, iron)
      g.ring(q, axis, 0.052, 0.019, 0.057, slate, 10)
    }
  }
}

function flank(g, s) {
  const path = (y, d) => Array.from({ length: 2 * bays + 1 }, (_, j) => panel(j / 2, s, y, d))
  // Oak runs in one piece over a shelf. The side strip under it and the
  // half round rub strip answer the brass on the plant's own handrail.
  girder(g, s, 0.981, 0, 0.112, 0.033, green)
  girder(g, s, 1.013, 0, 0.065, 0.035, iron)
  girder(g, s, 0.059, -0.003, 0.043, 0.133, green)
  girder(g, s, 0.127, -0.003, 0.092, 0.017, teal)
  g.sweep(path(1.062, 0), 0.053, worn, 14, true)
  g.sweep(path(0.863, -0.021), 0.017, honey, 9, true)
  g.sweep(path(0.203, 0.013), 0.014, slate, 7, true)
  const inward = mul(Z, -s)
  for (let j = 0; j <= bays; j++) {
    const at = (h, v = 0) => panel(j, s, h, v)
    if (j) g.box(...at(0.486), 0.085, 0.991, 0.093, green, 48)
    g.box(...at(0.112), 0.178, 0.221, 0.143, teal)
    g.box(...at(0.966), 0.187, 0.117, 0.152, teal)
    g.box(...at(0.23), 0.159, 0.023, 0.116, iron)
    g.box(...at(0.928), 0.211, 0.021, 0.157, iron)
    const u = norm(sub(panel(Math.min(j + 0.5, bays), s), panel(Math.max(j - 0.5, 0), s)))
    if (j && j < bays) {
      g.ring(at(1.062), u, 0.054, 0.011, 0.101, honey, 14)
      g.ring(at(1.062), u, 0.059, 0.003, 0.041, iron, 14)
    }
    const p = at(0.566)
    for (let dir of sides) {
      const n = mul(Z, dir * s)
      g.rod(p, plus(p, n, 0.059), 0.081, teal, 12, true)
      g.rod(plus(p, n, 0.058), plus(p, n, 0.064), 0.061, iron, 12, true)
      nut(g, plus(p, n, 0.065), n, 0.034, honey)
      for (const y of [0.063, 0.171, 0.956]) {
        const pin = plus(at(y), n, y > 0.81 ? 0.076 : 0.072)
        nut(g, pin, n, 0.022, slate)
      }
    }
    if (j === bays) continue
    for (let sign of sides) {
      const a = at(sign > 0 ? 0.13 : 0.965, sign * 0.018)
      const b = panel(j + 1, s, sign > 0 ? 0.964 : 0.13, sign * 0.018)
      g.girder(a, b, 0.029, 0.056, sign > 0 ? teal : green, Z)
    }
    // Set the studs a fraction above the slope of the deck. The
    // nut, cup and the die-stamped clevis all bear on both straps.
    const centre = blend(at(0.547), panel(j + 1, s, 0.547), 0.5)
    g.rod(plus(centre, inward, -0.047), plus(centre, inward, 0.047), 0.056, slate, 10, true)
    nut(g, plus(centre, inward, 0.047), inward, 0.027, honey)
    nut(g, plus(centre, inward, -0.047), mul(inward, -1), 0.027, iron)
  }
}
function lamp(g, p) {
  const shade = colour(M.green, 0x18403a)
  g.lathe(
    p,
    Y,
    [
      [-1.471, 0.065],
      [-1.336, 0.073],
      [-1.305, 0.06, honey],
      [-1.284, 0.054],
      [-0.46, 0.041],
      [-0.438, 0.056],
      [-0.393, 0.058],
      [-0.371, 0.047],
      [-0.268, 0.068],
      [-0.213, 0.142],
      [-0.18, 0.14],
      [-0.165, 0.118, honey],
      [-0.155, 0.001],
    ],
    shade,
    12,
  )
  g.lathe(
    p,
    Y,
    [
      [-0.171, 0.083],
      [-0.139, 0.107],
      [-0.125, 0.11],
      [0.127, 0.11],
      [0.158, 0.086],
    ],
    colour(M.globe, 0xf7cd91),
    18,
  )
  for (let j = 0; j < 8; j++) {
    const t = (j * TAU) / 8
    const q = add(p, [Math.sin(t) * 0.117, 0, Math.cos(t) * 0.117])
    g.rod(plus(q, Y, -0.173), plus(q, Y, 0.153), 0.007, iron, 5)
  }
  for (let s of sides) g.ring(plus(p, Y, s * 0.079), Y, 0.118, 0.008, 0.009, iron, 16)
  g.lathe(
    p,
    Y,
    [
      [0.132, 0.113],
      [0.139, 0.141],
      [0.169, 0.141],
      [0.18, 0.125, honey],
      [0.195, 0.204],
      [0.207, 0.206],
      [0.293, 0.061],
      [0.304, 0.043],
      [0.37, 0.035, honey],
      [0.41, 0, honey],
    ],
    shade,
    16,
  )
}
export function slip(g) {
  g.batch('gangway', { sampling: 0.581 }, () => {
    deck(g)
    beneath(g)
    flank(g, -1)
    flank(g, 1)
    for (const p of bridgePosts) lamp(g, p)
  })
}
