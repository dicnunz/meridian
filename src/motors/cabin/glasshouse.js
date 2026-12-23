import {
  PI,
  tau,
  cos,
  sin,
  max,
  min,
  mix,
  seq,
  plus,
  anchor,
  local,
  face,
  rounded,
  welt,
  ring,
  disk,
  edge,
  pad,
  rubber,
  gunmetal,
  black,
  sill,
  bone,
  nickel,
  seal,
  enamel,
  hoodVent,
  matte,
  leather,
  chrome,
  anodized,
  weave,
  bakelite,
  mesh,
  leftGlass,
  rightGlass,
  rearGlass,
  pilot,
} from './trim.js'
import { hinged } from './hinge.js'
import { axleStation } from '../platform.js'
import { stamp } from '../press.js'
import { imprint } from './ink.js'

// One datum for the eye visible in the exterior, the edge of the bonnet,
// the lower seal of the windscreen and the armature of the wipers.
export function windowLine(o) {
  const d = stamp(null, null, o.id, 2, true)
  const delta = axleStation(o.id) - 1.44
  const stretch = (z) => z + delta * min(1, max(-1, z / 0.968))
  const eye = [
    0.392,
    d.height - 0.223,
    stretch(d.utility ? 0.174 : d.gt ? -0.149 : o.id === 7 ? -0.052 : 0.074),
  ]
  const point = ([x, y, z]) => [1000 * (eye[0] - x), 1000 * (y - eye[1]), 1000 * (eye[2] - stretch(z))]
  const deck = (v) => point(d.deck(d.nose, v))
  const side = deck(0.885)
  let high = o.high ? -0.388 : o.small ? -0.387 : o.lux ? -0.346 : -0.305
  const y0 = deck(0)[1] + 1.8,
    y1 = 201,
    z0 = side[2] + 17,
    z1 = high * 1000
  const w0 = o.high ? 886 : 858,
    w1 = o.high ? 748 : o.gt ? 682 : 716
  const tilt = Math.atan2(z1 - z0, y1 - y0)
  const span = Math.hypot(y1 - y0, z1 - z0)
  const pane = (u, v) => {
    const t = u * 2 - 1
    return [
      392 + mix(w0, w1, v) * t,
      mix(y0, y1, v) + 14 * sin(v * PI) - 17 * t * t,
      mix(z0, z1, v) + 57 * t * t,
    ]
  }
  const foot = o.gt ? 858 : o.utility ? 638 : 968
  const head = o.utility ? 524 : 769
  const rearSill = o.high ? -214 : o.gt ? -161 : -188
  const quarter = (s, v) => [392 + s * mix(827, w1 - 61, v), mix(rearSill, 179, v), mix(foot, head, v)]
  const rearLight = (u, v) => {
    const end = quarter(1, v)
    return [392 + u * (end[0] - 392), end[1] + 21 * (1 - u * u), end[2] + 40 * (1 - u * u)]
  }
  return { foot, quarter, rearSill, rearLight, point, eye, pane, y0, y1, z0, z1, tilt, span, w0, w1, d }
}
export function exterior(B, o, shape = windowLine(o)) {
  const { d, point } = shape
  // Use the compound pressed surface and actual longitudinal stretch
  // of the exterior car. Leave optical room at the base for the cowl.
  const hood = (u, t, h = 0) => {
    const a = d.deck(mix(d.nose, d.join, t), u, h)
    return point(a)
  }
  const t = seq(26)
  const across = seq(68, -1, 1)
  B.patch(across, t, hood, bone, enamel)
  // The pressed lid stops well short of the windscreen. Bridge that
  // opening with an inset scuttle following the flange of both panels.
  const plenum = (u, m) => {
    const [t, h] = m
    const p = hood(u, 0)
    const q = shape.pane((1 - u) * 0.5, 0)
    return [mix(p[0], q[0], t), mix(p[1], q[1], t) + h, mix(p[2], q[2], t)]
  }
  B.patch(
    across,
    [
      [0, 0],
      [0.03, -6.4],
      [0.089, -13],
      [0.281, -17],
      [0.595, -17],
      [0.896, -11],
      [1, -6],
    ],
    plenum,
    0x171c20,
    matte,
  )
  welt(
    B,
    across.map((u) => plenum(u, [0.022, -2.6])),
    2.76,
    rubber,
    matte,
    7,
  )
  for (let s of [-1, 1]) {
    const U = seq(22, s * 0.143, s * 0.52)
    B.patch(
      U,
      [
        [0.168, -13],
        [0.61, -12],
      ],
      plenum,
      black,
      mesh,
    )
    for (let a of [0.261, 0.39, 0.519])
      welt(
        B,
        U.map((u) => plenum(u, [a, -11.77])),
        2.23,
        seal,
        matte,
        4,
      )
  }
  for (const s of [-1, 1]) {
    const f = (u, v) => point(d.side(s, mix(d.nose, d.join, u), v))
    const side = (s1, z) => {
      const v = hood(s, z),
        x = f(z, s1)
      return [x[0], x[1] + (v[1] - f(z, 1)[1]) * s1 ** 9, mix(x[2], v[2], s1 ** 8)]
    }
    // Blend back into the actual wing curve as it falls away.
    B.patch(seq(8, 0.71, 1), t, side, bone, enamel)
    const sink = o.gt ? 0.525 : o.high ? 0.618 : 0.579
    const line = t.map((v) => hood(s * (sink + 0.074 * v + 0.058 * v * v), v, 0.00052))
    welt(B, line, 1.643, rubber, matte, 6)
    welt(
      B,
      t.map((v) => hood(s * (sink + 0.003 + 0.074 * v + 0.058 * v * v), v, 0.00051)),
      0.93,
      bone,
      enamel,
      5,
    )
    if (o.gt) {
      for (let j = 0; j < 4; j++) {
        const offset = 0.38 + j * 0.026
        const loc = (u) => hood(s * (0.289 + u * 0.079), offset + 0.034 * (1 - u), 0.001)
        welt(B, seq(8).map(loc), 5.7, black, hoodVent, 6)
        welt(
          B,
          seq(8).map((u) => plus(loc(u), 0, 2.8, 3.91)),
          3.71,
          bone,
          enamel,
          7,
        )
      }
    }
  }
  welt(
    B,
    across.map((u) => hood(u, 0.998, 0.0003)),
    1.17,
    seal,
  )
  if (o.lux) {
    const [x, y, z] = hood(0, 0.972)
    const p = anchor(x, y + 28, z, -0.031)
    ring(
      B,
      p,
      18,
      [
        [-3.1, -2],
        [0, -2],
        [0, 1],
        [-3.1, 1],
        [-3.1, -2],
      ],
      nickel,
      chrome,
      32,
    )
    B.rod(p(0, -25), p(0, 11), 1.881, nickel, chrome, 8)
    for (let s of [-1, 1]) B.rod(p(0, -2), p(15 * s, 7), 1.6, nickel, chrome, 8)
    B.oval(x, y + 1.25, z, 12, 4, 22, nickel, chrome, 19, 8)
  }
}
function mirror(B, s, o) {
  // Turn the glass toward the driver. The passenger side turns less
  // because the observer is farther from that door.
  const x = 392 + s * (o.high ? 1091 : o.gt ? 1036 : 1053)
  const y = o.high ? -183 : o.gt ? -119 : -149,
    z = o.high ? -813 : o.gt ? -768 : -795
  const side = s < 0
  const normal = side ? 0.397 : -0.572
  const p = anchor(x, y, z, -0.052, normal, s * 0.034)
  const w = o.high ? 239 : o.gt ? 205 : 212,
    h = o.high ? 157 : o.gt ? 102 : 119
  const r = o.high ? 31 : o.gt ? 42 : 39
  const neck = [392 + s * 918, y - (o.gt ? 110 : 92), z + 2]
  // Moulded triangular mirror sail following the rake of the quarter
  // glass. The lower return buries the joint inside the door sill.
  const sail = (u, v) => {
    const w = 168 - 131 * v
    return [392 + s * (897 - v * 16 + 19 * u), neck[1] - 91 + 151 * v, neck[2] - 77 + w * u + 39 * v]
  }
  B.patch(5, 6, sail, seal, leather)
  for (let s of [0, 1])
    welt(
      B,
      seq(9).map((v) => sail(s, v)),
      6.8,
      seal,
      matte,
      7,
    )
  welt(
    B,
    seq(9).map((t) => sail(t, 1)),
    6.8,
    seal,
    matte,
    7,
  )
  B.oval(...neck, 24, 57, 66, rubber, matte, 19, 12)
  B.oval(...plus(neck, -s * 7, -1, -3), 21, 61, 73, seal, matte, 17, 10)
  const tip = p(-s * w * 0.281, -h * 0.273, -39)
  const elbow = plus(neck, s * 51, 12, 8)
  B.rod(neck, elbow, 29, seal, matte, 15, 23)
  B.rod(elbow, tip, 23, seal, matte, 15, 19)
  B.oval(...elbow, 23, 25, 23, sill, matte, 16)
  welt(B, [plus(neck, 0, -5, 29), plus(elbow, 0, -5, 23), plus(tip, 0, -5, 19)], 3, gunmetal, chrome, 7)
  const shell = rounded(w, h, r, 11)
  B.patch(
    shell,
    [
      [0.13, -105],
      [0.379, -101],
      [0.631, -87],
      [0.87, -71],
      [1, -53],
      [1.04, -37],
      [1.048, -24],
      [1.04, -14],
      [1.025, -12],
    ],
    ([a, b], [t, d]) => p(t * a, t * b, d),
    bone,
    enamel,
    true,
  )
  face(B, local(p, 0, 0, -105), w * 0.136, h * 0.136, r * 0.121, bone, enamel, 6)
  edge(
    B,
    p,
    w,
    h,
    r,
    [
      [0, -19, 1.043],
      [0, -12, 1.047],
      [0, -6, 1.039],
      [0, -2, 1.021],
      [0, 0],
      [3, -0.3],
      [5, -1.9],
      [5.27, -6],
      [8, -9],
    ],
    rubber,
    matte,
    11,
  )
  edge(
    B,
    p,
    w - 10.6,
    h - 10.6,
    r - 5.3,
    [
      [0, -6],
      [0.4, -4],
      [1.88, -3],
      [3, -4.6],
      [3, -8],
    ],
    gunmetal,
    anodized,
    10,
  )
  face(B, local(p, 0, 0, -6), w - 15, h - 15, r - 7, bone, side ? leftGlass : rightGlass, 13)
  if (o.high)
    welt(
      B,
      seq(12).map((t) => p(-w * 0.46 + w * 0.92 * t, -h * 0.232, -5.42)),
      1.05,
      seal,
      matte,
      5,
    )
}
export function rear(B, o, k) {
  // Measure both ends of the stalk from the actual windscreen.
  // Its upper corners curve inward by as much as 57 mm, so the flat
  // face has less room there than at the central mounting button.
  const z = min(k.z1 + 11, -325)
  const x = 13 - 0.729 * z, y = 8 - 0.273 * z
  const w = o.lux ? 216 : 207,
    h = o.high ? 66 : 61
  const p = anchor(x, y, z, 0.117, -0.161, 0.012)
  const pivot = p(0, 9, -28)
  const [a, b, c] = k.pane(.469, .916)
  const mount = anchor(a, b-22*sin(k.tilt), c+22*cos(k.tilt), k.tilt)
  const foot = mount(0,6,2)
  const toe = mount(-31,5,33)
  B.rod(pivot, toe, 10, rubber, bakelite, 12, 9)
  B.rod(toe, foot, 9, seal, matte, 12, 17)
  B.oval(...toe, 14, 13, 16, sill, bakelite, 14, 8)
  pad(B, mount, 87, 81, 18.83, 26, 7, rubber, bakelite, 7, true)
  // Bond the back of the button to the compound curve. The extrusion
  // starts within the soft adhesive and finishes inside the moulding.
  const border = rounded(72,65,18,5)
  const contact = (x,y) => {
    const v = .916 + y/k.span
    const u = .469 + x/(2*mix(k.w0,k.w1,v))
    const [a,b,c] = k.pane(u,v)
    return [a, b-.219*sin(k.tilt), c+.219*cos(k.tilt)]
  }
  B.patch(border, 1, ([x,y],depth) => depth?mount(x,y,-17.831):contact(x,y), black, matte, true)
  B.patch(border, 7, ([x,y],fraction) => contact(x*(1-.992*fraction),y*(1-.992*fraction)), black, matte, true)
  pad(B, local(mount, 0, 7, 3), 65, 53, 7, 17, 3.4, seal, matte)
  for (let j = -3; j <= 3; j++) B.rod(mount(j * 7, -11, 3.5), mount(j * 7, 25, 3.5), 1, black, matte, 5)
  const r = o.gt ? 20 : 13
  edge(
    B,
    p,
    w,
    h,
    r,
    [
      [17, -31],
      [6, -26],
      [2, -19],
      [0, -9],
      [1, -3],
      [2, -1],
      [4.24, 0],
      [6, -1.72],
      [6, -4],
    ],
    seal,
    bakelite,
    10,
  )
  face(B, local(p, 0, 0, -30.824), w - 28, h - 29, 12, seal, matte)
  face(B, local(p, 0, 0, -2.5), w - 10, h - 10, r - 5, 0xffffff, rearGlass, 10)
  pad(B, local(p, 0, -h * 0.51, -4), 49, 10, 13, 3, 1.3, black, matte, 5, true)
  disk(B, local(p, 15, -h * 0.51, -2.19), 2, 4, 0x91eea8, pilot, 12)
  pad(B, local(p, -5, -h * 0.517, -1), 22, 6, 4, 2, 1, gunmetal, anodized, 4)
}
function header(B, o, k) {
  const { w1, z1, y1 } = k
  const edgeColour = o.lux ? 0x968675 : o.high ? 0x6e6c64 : o.gt ? 0x252629 : 0x575959
  const roof = (u, v, h = 0) => [
    392 + u * (w1 + 3),
    y1 - 6 - 24 * u * u + 9 * Math.sin(PI * v) + h,
    z1 + 43 * u * u + 1321 * v,
  ]
  B.patch(seq(20, -1, 1), 9, roof, edgeColour, weave)
  // Moulded sun visors, reading lamps, a lidded vanity mirror and
  // tiny stamped safety illustrations on the passenger side.
  const control = anchor(392, 182, z1 + 105, PI * 0.5)
  pad(B, control, 209, 233, 47, 46, 13, seal, matte, 8, true)
  pad(B, local(control, 0, 0, 2), 180, 161, 17, 34, 7, gunmetal, anodized, 9)
  for (let s of [-1, 1]) {
    const p = anchor(392 + s * 374, 178, z1 + 113, PI * 0.51, 0, 0.097 * s)
    pad(B, p, 457, 182, 28, 43, 12, edgeColour, weave, 8, true)
    edge(
      B,
      p,
      425,
      156,
      35,
      [
        [1, -1],
        [1, 1],
        [3, 1],
        [3, -2],
      ],
      rubber,
      matte,
    )
    if (s > 0) {
      pad(B, local(p, 0, 0, 2), 276, 109, 9, 16, 3.2, 0x655b55, leather)
      pad(B, local(p, 0, -44, 4), 62, 6, 4, 2, 1.4, gunmetal, anodized)
    } else {
      pad(B, local(p, 84, 0, 1.2), 154, 64, 4, 8, 1, 0xb6ac95, matte)
      imprint(B, local(p, 84, 13, 1.47), 97, 24, 'AIRBAG', black)
      for (let k = 0; k < 5; k++)
        B.rod(p(27, -k * 4, 1.54), p(132 - 7 * (k % 2), -k * 4, 1.54), 0.74, 0x595247, matte, 4)
    }
    const key = local(control, 51 * s, -9, 7)
    disk(B, key, 35, 16, seal, bakelite, 36)
    disk(B, local(key, 0, 0, 3), 31, 7, nickel, chrome, 30)
    disk(B, local(key, 0, 0, 5), 25, 6, 0x978d7d, mesh, 28)
  }
  const frame = (u) => plus(k.pane(u, 1), 0, -6, 10)
  const path = seq(40).map(frame)
  welt(B, path, 21, black, matte, 10)
  welt(
    B,
    path.map((a) => plus(a, 0, 4, 14)),
    25.1,
    edgeColour,
    weave,
    12,
  )
  for (let s of [-1, 1]) {
    const rim = (t) => k.pane(s === 1 ? 1 : 0, t)
    const right = (t) => plus(rim(t), s * (28 + 8 * t), -5, 22)
    const pillar = (t) => plus(rim(t), -s * 17, 1, 1)
    B.patch(
      seq(48),
      seq(17),
      (u, t) => {
        const q = right(t),
          a = tau * u
        const w = 44 + 15 * (1 - t) ** 3
        return plus(q, s * w * cos(a), -w * 0.669 * sin(a), w * 0.745 * sin(a))
      },
      edgeColour,
      weave,
      true,
    )
    welt(B, seq(21).map(pillar), 14.3, black, matte, 10)
    welt(
      B,
      seq(21).map((t) => plus(rim(t), 1, -3, 18)),
      19.38,
      edgeColour,
      weave,
      11,
    )
    welt(
      B,
      seq(14).map((t) => plus(rim(t), s * 58, 0, 53)),
      13.3,
      rubber,
      matte,
      10,
    )
    welt(
      B,
      [
        plus(right(1), 0, -14, -21),
        plus(right(1), s * 16, -12, 531),
        plus(right(1), s * 3, -21, o.utility ? 847 : 1022),
      ],
      33.1,
      seal,
      matte,
      14,
    )
    if (s < 0) {
      const at = right(0.77)
      const p = anchor(at[0] + 47, at[1] - 17.1, at[2] + 27.6, 0.54, 0.903, -0.37)
      pad(B, p, 37, 13, 23, 6.5, 1.6, 0x3a3934, bakelite, 4)
      imprint(B, local(p, 0, 0, 0.2), 32.5, 9.6, 'SRS', 0x919086)
    }
    hinged(B, () => mirror(B, s, o))
  }
  rear(B, o, k)
}
export function enclosure(B, o, k) {
  header(B, o, k)
  const lower = seq(48).map((u) => k.pane(u, 0))
  welt(B, lower, 17, seal, matte, 8)
  B.patch(
    48,
    [0, 0.27, 1],
    (u, t) => {
      const v = k.pane(u, 0)
      return [v[0], mix(v[1], -363, t) - 19 * t * (1 - t), mix(v[2], -932, t)]
    },
    black,
    matte,
  )
}
export function pane(B, k) {
  B.patch(22, 14, k.pane, 0xffffff)
  B.patch(seq(21, -1, 1), 5, k.rearLight, 0xffffff, 2)
  // The side panes follow the same front edge as the A-pillars.
  for (let s of [-1, 1]) {
    hinged(B, () =>
      B.patch(
        12,
        6,
        (t, v) => {
          const point = k.pane(s < 0 ? 0 : 1, v)
          const u = sin(PI * t)
          const a = 10 * max(0, 1 - t * 8)
          return [
            392 + s * (mix(k.w0, k.w1, v) + 41 + 50 * u + 7 * v - a),
            mix(point[1], mix(-304, 175, v), t),
            mix(point[2] + 11, k.foot, t),
          ]
        },
        0xffffff,
        1,
      ),
    )
  }
}
export function sweep(B, length) {
  const start = B.tints.length
  const heel = 0.377 * length
  const boss = 0.71 * length
  // A narrow flexible wiping edge captured between the spring strips.
  // Keep the contact line within 25 microns of the curved glass.
  const rib = (profile, colour, finish = matte, density = 31) => {
    B.patch(
      profile,
      density,
      ([y, z], f) => [-(heel + (length - heel) * f), y, z],
      colour,
      finish,
      true,
    )
  }
  rib([
    [-0.44,-0.024],[0.44,-0.024],[1.64,-3.19],[3.1,-3.56],[3.1,-4.31],
    [1.42,-4.48],[1.63,-6.28],[4.38,-6.89],[4.47,-9.18],[-4.47,-9.18],
    [-4.38,-6.89],[-1.63,-6.28],[-1.42,-4.48],[-3.1,-4.31],[-3.1,-3.56],
    [-1.64,-3.19],[-0.44,-0.024],
  ], rubber)
  rib([
    [-6.4,-10.1],[-5.8,-8.36],[5.8,-8.36],[6.5,-10.15],
    [6.1,-11.19],[-5.8,-11.15],[-6.4,-10.1],
  ], gunmetal, anodized)
  rib([
    [-6.16,-10.924],[6.31,-10.924],[6.31,-13.54],
    [4.21,-19.86],[3.34,-20.36],[2.17,-19.77],
    [-6.11,-13.57],[-6.16,-10.924],
  ], sill, bakelite)
  for (const x of [heel, length])
    pad(B, anchor(-x, 0, -3.2), 10.74, 14, 17.47, 3.4, 1.6, seal, matte, 4, true)
  // Riveted spring saddle, pin, pressed channel arm, splined nut.
  pad(B, anchor(-boss, 0, -13.3), 56.2, 18.7, 14.7, 4.23, 2, black, bakelite, 5, true)
  for (const side of [-1,1]) {
    pad(B, anchor(-boss, 10.1*side, -17), 32, 2.83, 12.1, 1.3, .8, gunmetal, anodized, 4, true)
    disk(B, anchor(-boss, 12.2*side, -22.7, -side*PI*.5), 3.727, 3.9, nickel, chrome, 12)
  }
  B.patch(
    rounded(13.6, 8.3, 3.25, 3),
    15,
    ([y,z], f) => [-boss*f, y*(1.52-.63*f), z-17.21-10.6*f-5*sin(PI*f)],
    black, matte, true,
  )
  pad(B, anchor(-32, 0, -10.92), 91.4, 26.5, 14.48, 7, 3.82, seal, matte, 5, true)
  disk(B, anchor(0, 0, -1.9), 18.31, 19.62, gunmetal, matte, 27)
  disk(B, anchor(0, 0, -19.8), 12.3, 8.78, sill, anodized, 23)
  disk(B, anchor(0, 0, -26.6), 8.1, 6.73, gunmetal, matte, 6)
  const mark = length > 700 ? 192 : 160
  for (let i = start + 3; i < B.tints.length; i += 4) B.tints[i] += mark
}
