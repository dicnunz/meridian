import {
  abs,
  sin,
  cos,
  PI,
  tau,
  exp,
  seq,
  mix,
  max,
  anchor,
  local,
  welt,
  stitch,
  pad,
  face,
  disk,
  ring,
  edge,
  plus,
  rubber,
  gunmetal,
  nickel,
  aluminium,
  bone,
  sill,
  black,
  seal,
  leather,
  mesh,
  cotton,
  pilot,
  weave,
  anodized,
  knurl,
  bakelite,
  matte,
  chrome,
  alcantara,
} from './trim.js'
import { imprint } from './ink.js'
import { hinged } from './hinge.js'
import { button } from './fascia.js'

function seat(B, x, o) {
  const p = anchor(x, -305, 238, 0.16)
  const s = x > 392 ? 1 : -1
  // The backrest and cushion are both made of transverse foam
  // sections. Turn the side bolsters inward at the shoulders.
  const surface = (u, v, seat) => {
    const w = abs(u)
    const y = v * 724 - 441 - 52 * w ** 7 * v ** 4
    const k = exp(-(((w - 0.819) / 0.161) ** 2))
    const upright = sin(v * PI) ** 0.68
    const trim = 1.19 * sin(w * 57.6)
    if (seat)
      return [
        x + u * (233 + 28 * sin(PI * v)),
        -717 + 81 * k * upright - 16 * upright - 30 * v + trim,
        219 - 575 * v + 28 * v ** 6 * w ** 6,
      ]
    return p(
      u * (205 + upright * 56),
      y,
      -31 - 33 * v * v - (o.gt ? 91 : 68) * k * (0.612 + 0.617 * upright) - trim,
    )
  }
  const U = seq(28, -1, 1),
    V = seq(17)
  for (const seat of [true, false]) {
    const at = (u, v) => surface(u, v, seat)
    B.patch(U, V, at, o.seat, leather)
    const face = (u, v) => plus(at(u, v), 0, seat ? 2 : 0, seat ? 0 : -2)
    B.patch(
      seq(21, -0.59, 0.59),
      V,
      face,
      o.gt ? o.skin : o.seat,
      o.gt ? alcantara : o.lux ? leather : weave,
    )
    for (const a of [-1, 1]) {
      const base = V.map((v) => face(a * 0.61, v))
      welt(B, base, 3.137, o.pipe, leather, 6)
      stitch(
        B,
        base.map((t) => plus(t, a * 3.9, seat ? 2 : 0, seat ? 0 : -2)),
        0.814,
        o.thread,
        cotton,
        7.66,
      )
      const back = (v, t) => {
        const turn = sin(t * PI) ** 0.62
        const bulge = 19 * turn * sin(v * PI) ** 0.37
        return plus(at(a, v), a * (bulge - 19 * t), seat ? -132 * t : -5 * t, seat ? -7 * t : 140 * t)
      }
      B.patch(V, [0, 0.045, 0.119, 0.277, 0.511, 0.795, 0.938, 1], back, o.seat, leather)
      const seam = V.map((v) => back(v, 0.369))
      welt(B, seam, 1.3, o.pipe, leather, 6)
      stitch(
        B,
        V.map((v) => plus(back(v, 0.307), a * 0.716, 0, 0)),
        0.77,
        o.thread,
        cotton,
        6.71,
      )
    }
    for (let v of [0, 1])
      B.patch(
        U,
        [0, 0.061, 0.218, 0.454, 0.79, 0.952, 1],
        (u, t) => {
          const crown = 12 * sin(t * PI) ** 0.5 * (1 - abs(u) ** 7)
          return plus(
            at(u, v),
            -u * 19 * t,
            seat ? -132 * t : (v * 2 - 1) * crown - 5 * t,
            seat ? (1 - v * 2) * crown - 7 * t : 140 * t,
          )
        },
        o.seat,
        leather,
      )
    B.patch(U, V, (u, v) => plus(at(u, v), -u * 19, seat ? -132 : -5, seat ? -7 : 140), o.seat, leather)
    const lines = o.gt ? 5 : o.lux ? 9 : 6
    for (let j = 1; j <= lines; j++) {
      const path = seq(13, -0.607, 0.607).map((u) => face(u, j / (lines + 1)))
      welt(B, path, 1.916, o.gt ? o.pipe : o.seat, leather, 6)
    }
  }
  const restraint = anchor(x, 81, 184, -0.114, PI)
  pad(B, restraint, 291, 157, 163, 68, 33, o.seat, leather, 10, true)
  pad(B, local(restraint, 0, -4, 8), 257, 135, 31, 53, 14, o.seat, leather, 9)
  edge(
    B,
    restraint,
    267,
    140,
    55,
    [
      [0, -1],
      [0, 2],
      [1, 4],
      [3, 4],
      [4, -3],
    ],
    o.pipe,
    leather,
    9,
  )
  for (let s of [-1, 1]) B.rod([x + s * 82, -95, 294], [x + s * 82, 35, 294], 9, nickel, chrome, 11)
  if (o.gt) imprint(B, local(restraint, 0, -16, 9), 111, 34, 'badge', o.thread)
  const clip = anchor(x - s * 231, -631, 111, -0.116)
  pad(B, clip, 48, 107, 76, 9, 4, rubber, bakelite, 4, true)
  pad(B, local(clip, 0, 52, -35, -PI / 2), 32, 56, 18, 7, 2, 0x9a241c, bakelite)
}
function edgeSpeaker(B, p, s) {
  edge(
    B,
    local(p, -s * 26, 11, 2.6),
    99,
    41,
    20,
    [
      [0, -2],
      [0, 0],
      [1, 1],
      [2, 0],
      [2, -0.9],
    ],
    gunmetal,
    anodized,
    7,
  )
}
function door(B, s, o, k) {
  const p = anchor(392 + s * 906, 0, 0, 0, (-s * PI) / 2)
  const along = (z, y, h = 0) => p(z * s, y, h)
  const sillY = o.high ? -264 : o.gt ? -219 : -245
  const X = seq(37, -1056, 683)
  const edge = (z, v) =>
    along(
      z,
      sillY + (19 * z) / 491 + 9 * Math.sin(z * 0.004) + v[0] - 83 * Math.pow(max(0, -z / 1056), 5),
      v[1] + 12 * (z / 871) ** 2,
    )
  B.patch(
    X,
    [
      [-892, 61],
      [-461, 49],
      [-171, 55],
      [-115, 73],
      [-86, 81],
      [-32, 72],
      [-11, 66],
      [-4, 62],
      [0, 48],
      [4, 8],
      [2, -31],
      [-11, -46],
    ],
    edge,
    o.skin,
    leather,
  )
  welt(
    B,
    X.map((z) => edge(z, [-2, -22])),
    9.14,
    black,
    matte,
    8,
  )
  welt(
    B,
    X.map((z) => edge(z, [2, 10])),
    3.47,
    gunmetal,
    chrome,
    8,
  )
  welt(
    B,
    X.map((z) => edge(z, [-78, 82])),
    2.9,
    o.pipe,
    leather,
    5,
  )
  stitch(
    B,
    X.map((z) => edge(z, [-67, 81])),
    0.676,
    o.thread,
    cotton,
    6.41,
  )
  // A return tucked under the dashboard closes the front ends of both door cards.
  const recess = [0, 0.16, 0.36, 0.52, 0.74, 0.89, 1]
  const jamb = (t, f) => {
    const a = edge(mix(-1041, -638, t), [0, 37])
    const lip = k.pane(s < 0 ? 0 : 1, 0.11 * t)
    const c = [392 + s * (855 - 26 * t), a[1] + 8 + 27 * (1 - t), mix(lip[2], -638, t)]
    const h = max(a[1], mix(lip[1] - 16, a[1], t))
    c[1] = h + 3
    return [mix(c[0], a[0] + s * 78, f), mix(c[1], a[1] - 53, f) + 9 * sin(PI * f), mix(c[2], a[2], f)]
  }
  B.patch(recess, 7, jamb, seal, leather)
  B.patch(recess, [0, 1], (t, h) => plus(jamb(t, 0), -s * 8 * h, -249 * h, -27 * h), seal, matte)
  const foot = along(-765, sillY - 43, 22)
  const mount = anchor(...foot, 0, -s * PI * 0.44, 0.014 * s)
  pad(B, mount, 217, 72, 48, 27, 8, rubber, matte, 7, true)
  pad(B, local(mount, -s * 26, 11, 2.2), 97, 39, 8, 19, 3, gunmetal, mesh, 6)
  edgeSpeaker(B, mount, s)
  const fillet = (z, h) => edge(z, [-89 - h * 61, 81 - 6 * h])
  B.patch(X, 4, fillet, o.fillet, o.grain)
  welt(
    B,
    X.map((z) => fillet(z, 1)),
    3.147,
    aluminium,
    chrome,
  )
  welt(
    B,
    X.map((z) => fillet(z, 0.87)),
    1.32,
    o.lit,
    pilot,
    5,
  )
  pad(B, local(p, 11 * s, -436, 74), 1062, 188, 44, 72, 18, o.seat, leather, 6, true)
  const latch = local(p, -198 * s, -372, 86, 0, 0.057 * s, 0.063 * s)
  pad(B, latch, 269, 71, 28, 29, 8, seal, bakelite, 5)
  pad(B, local(latch, 0, 0, 3), 248, 59, 8, 23, 3, black, matte, 6)
  const lift = (t) => latch(s * mix(-72, 88, t), 11 * sin(t * 2.71), 8 + 13 * sin(t * 2.78))
  const bez = seq(11).map(lift)
  welt(B, bez, 9.79, aluminium, chrome, 9)
  welt(
    B,
    bez.map((p) => plus(p, 0, -6, 0)),
    6.17,
    gunmetal,
    anodized,
  )
  button(B, local(latch, -99 * s, 0.51, 9), 28, 23, 'LOCK')
  const rest = local(p, -20 * s, -551, 191, 0.12)
  pad(B, rest, 694, 88, 163, 42, 18, o.seat, leather, 7, true)
  const top = local(rest, -113 * s, 38, -63, -PI * 0.5)
  pad(B, top, 312, 89, 26, 34, 7, o.skin, bakelite)
  const count = s < 0 ? 4 : 1
  for (let j = 0; j < count; j++) {
    const key = local(top, (13 + (j >> 1) * 66) * s, count === 1 ? 0 : j % 2 === 1 ? -18 : 18, 4)
    pad(B, key, 63, 32, 13, 7, 3, seal, bakelite, 3)
    button(B, local(key, -3 * s, 0, 7, 0, -0.147 * s), 43, 26, 'window')
    pad(B, local(key, 14 * s, 0, 11), 4, 23, 4, 1, 0.87, nickel, chrome, 2)
  }
  if (s < 0) {
    disk(B, local(top, 87, 0, 3), 32, 18, gunmetal, anodized)
    disk(B, local(top, 87, 0, 9), 21, 12, sill, leather)
    disk(B, local(top, 87, 0, 16), 14, 14, aluminium, chrome)
  }
  const port = local(p, -511 * s, -666, 80)
  disk(B, port, 96, 82, black, bakelite, 36)
  disk(B, local(port, 0, 0, 6), 89, 11, gunmetal, mesh, 40)
  ring(
    B,
    port,
    92,
    [
      [-5, 6],
      [-4, 7],
      [0, 6],
      [2, 1],
    ],
    aluminium,
    chrome,
    41,
  )
  const belt = local(p, 326 * s, 0, 42, 0.034 * s, -0.091 * s)
  // Return the B post inward at the headlining, following the rake of the glass.
  const cover = (t) => (907 - k.w1) * 0.901 * max(0, 2 * t - 1.21) ** 1.359
  B.patch(
    seq(8, -1, 1),
    9,
    (u, t) => belt(65 * u, mix(-192, 180, t), 3 + cover(t) + 4 * cos(u * PI)),
    o.gt ? o.skin : 0x444447,
    weave,
  )
  for (let d of [-1, 1]) {
    const turn = (t) => belt(65 * d, mix(-192, 180, t), cover(t) + 1)
    B.patch(seq(9), [0, 1], (t, v) => plus(turn(t), s * 124 * v, 2, 3 * d * v), sill, leather)
    welt(B, seq(9).map(turn), 7.3, seal, matte, 7)
  }
  pad(B, belt, 132, 422, 111, 26, 16, seal, weave, 5, true)
  pad(B, local(belt, 0, 23, 9), 89, 82, 27, 29, 9, seal, matte, 5)
  pad(B, local(belt, 0, 13, 16), 73, 24, 32, 11, 5, gunmetal, anodized, 5)
  B.patch(
    [0, 1],
    [0, 0.012, 0.119, 0.93, 1],
    (v, t) => belt((v - 0.5) * 49 - s * 44 * t, 15 - t * 811, 19 + 24 * sin(PI * t)),
    rubber,
    weave,
  )
}
function rearCabin(B, o, k) {
  // Finish the rear quarters so an over-shoulder glance can still see
  // the trim, seal, quarter glass, shelf and rear headrests.
  const { foot, rearSill: sill, quarter: post, rearLight: split } = k
  const high = o.utility
  for (let s of [-1, 1]) {
    const edge = (v) => post(s, v)
    const width = o.gt ? 262 : high ? 117 : 194
    const over = (v, t) => {
      const d = post(s, v)
      const q = sin(t * PI)
      return plus(
        d,
        s * (12 * t - 29 * q + 14 * v),
        -87 * (1 - v) * t + 14 * v,
        -width * t * (1 - v * 0.47),
      )
    }
    B.patch(seq(11), 8, over, o.gt ? o.skin : o.high ? 0x505151 : 0x6d6961, weave)
    welt(B, seq(14).map(edge), 13.4, sillColour(o), matte, 8)
    welt(
      B,
      seq(14).map((v) => over(v, 1)),
      18.1,
      seal,
      matte,
      8,
    )
    const lip = (t, u) => [
      392 + s * (870 - u * 166 - 74 * t),
      sill - 44 - 18 * t - 313 * u,
      mix(543, foot + 31, t),
    ]
    B.patch(8, 4, lip, o.seat, leather)
    const block = anchor(392 + s * 381, sill + 43, foot - 246, -0.21, PI)
    pad(B, block, 274, 167, 153, 45, 21, o.seat, leather, 7, true)
    for (let x of [-68, 68]) B.rod(block(x, -156, -67), block(x, -56, -67), 7, gunmetal, anodized, 9)
    const bench = anchor(392 + s * 399, sill - 301, foot - 284, 0, PI)
    pad(B, bench, 801, 446, 155, 77, 36, o.seat, leather, 6, true)
    for (let j of [-1, 1])
      welt(B, [bench(j * 182, 157, 1), bench(j * 182, -123, 2)], 2.7, o.pipe, leather, 6)
  }
  for (let v of [0, 1])
    welt(
      B,
      seq(24, -1, 1).map((t) => split(t, v)),
      21,
      seal,
      matte,
      9,
    )
  const shelf = (u, p) => {
    const [a, y] = p,
      q = split(u, 0)
    return [q[0], mix(q[1], sill - 106, a) + y, mix(q[2], foot - 249, a)]
  }
  B.patch(
    seq(21, -1, 1),
    [
      [0, 0],
      [0.41, -1],
      [0.67, -3],
      [0.72, -1],
      [0.81, -3],
      [0.94, -11],
      [1, -17],
      [1, -128],
    ],
    shelf,
    seal,
    weave,
  )
  B.patch(seq(19, -1, 1), 5, (u, t) => plus(split(u, 1), 0, 14 + 9 * t, -162 * t), o.skin, weave)
  for (let s of [-1, 1]) {
    B.patch(6, 4, (t, v) => plus(shelf(s, [t, 0]), s * 71, -119 * v, 0), seal, leather)
  }
}
function sillColour(o) {
  return o.gt ? 0x252629 : 0x434242
}
function consoleBox(B, o) {
  const p = anchor(392, -626, -143, -1.486)
  pad(B, p, 268, 1051, 431, 68, 25, seal, leather, 8, true)
  pad(B, local(p, 0, 128, 16), 238, 729, 61, 49, 17, o.fillet, o.grain, 7)
  const surround = local(p, 0, 186, 23)
  pad(B, surround, 204, 204, 21, 42, 7, gunmetal, anodized, 7)
  pad(B, local(surround, 0, 0, 2.2), 196, 194, 17, 39, 6, seal, bakelite, 7)
  if (o.gt || o.lux) {
    const stick = local(surround, 13, 9, 31)
    disk(B, stick, 53, 39, aluminium, anodized, 38)
    ring(
      B,
      stick,
      52,
      [
        [0, -18],
        [1, -15],
        [1, -2],
        [0, -1],
      ],
      aluminium,
      knurl,
      42,
    )
    disk(B, local(stick, 0, 0, 1.9), 49, 6, sill, bakelite, 40)
    pad(B, local(stick, 0, 31, 3.4), 6, 16, 3, 2, 1, o.lit, pilot, 4)
    imprint(B, local(stick, 0, -9, 2.1), 71, 19, 'edition')
  } else {
    const reach = seq(38),
      cuff = local(surround, 8, 0, 3)
    B.patch(
      reach,
      seq(12),
      (u, t) => {
        const a = tau * u,
          r = mix(79, 11, t ** 0.653) + 3 * sin(11 * a + t)
        return cuff(r * cos(a), r * sin(a) - 31 * t, 131 * t)
      },
      black,
      leather,
      true,
    )
    pad(B, local(cuff, 0, -29, 156, 0.12), 68, 87, 69, 31, 18, gunmetal, anodized, 7, true)
    pad(B, local(cuff, 0, -33, 161, 0.12), 59, 79, 42, 28, 15, o.seat, leather, 6)
  }
  for (let j = 0; j < 4; j++) {
    const t = local(surround, -72, 65 - j * 41, 4.6)
    imprint(B, t, 31, 29, ['P', 'R', 'N', 'D'][j], j === 3 ? o.lit : bone)
  }
  for (let j of [-1, 1]) {
    const cup = local(p, j * 49, 1, 24)
    disk(B, cup, 49, 15, gunmetal, anodized, 28)
    disk(B, local(cup, 0, 0, 1), 46, 7, black, matte, 29)
    ring(
      B,
      cup,
      46,
      [
        [-3, -1],
        [-2, 3],
        [0, 4],
        [2, 4],
        [3, 0],
      ],
      aluminium,
      chrome,
      33,
    )
  }
  pad(B, local(p, 0, -312, 77), 249, 369, 167, 64, 31, o.seat, leather, 8, true)
  for (let s of [-1, 1]) stitch(B, [p(96 * s, -418, 77), p(96 * s, -218, 77)], 0.85, o.thread)
}
export function seating(B, o, k) {
  B.bar(392, -1098, 11, 1874, 184, 2114, 0x161a1c, weave)
  B.bar(392, -814, -1086, 1931, 801, 249, rubber, matte)
  B.bar(392, -699, 772, 1768, 791, 197, seal, leather)
  rearCabin(B, o, k)
  B.bar(392, -857, -912, 1763, 676, 198, seal, matte)
  for (const s of [-1, 1]) hinged(B, () => door(B, s, o, k))
  seat(B, 784, o)
  consoleBox(B, o)
}
