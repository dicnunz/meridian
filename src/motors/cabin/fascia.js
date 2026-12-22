import {
  sin,
  cos,
  tau,
  PI,
  max,
  min,
  mix,
  seq,
  anchor,
  local,
  welt,
  stitch,
  edge,
  face,
  pad,
  disk,
  ring,
  black,
  rubber,
  seal,
  sill,
  bone,
  aluminium,
  nickel,
  gunmetal,
  matte,
  leather,
  bakelite,
  anodized,
  chrome,
  mesh,
  louver,
  knurl,
  cotton,
  coat,
  pilot,
  map,
  exp,
  twill,
  chronometer,
} from './trim.js'
import { imprint } from './ink.js'
import { binnacle } from './instruments.js'

export function button(B, root, w, h, label, col = seal, light = bone) {
  pad(B, root, w, h, 8, min(h * 0.19, 3.9), 1.13, col, bakelite, 3)
  imprint(B, local(root, 0, 0, 0.137), min(w * 0.929, h * 1.84), h * 0.641, label, light)
}
function knob(B, p, r, txt, highlight) {
  const steps = r > 14 ? 34 : 24
  disk(B, local(p, 0, 0, -9), r + 3, 7, black, bakelite, steps)
  ring(
    B,
    p,
    r,
    [
      [0.4, -12],
      [2.9, -11],
      [2.9, -9],
      [2.3, -8],
      [0.4, -8],
    ],
    gunmetal,
    chrome,
    steps,
  )
  disk(B, p, r, 14, rubber, leather, steps)
  ring(
    B,
    p,
    r,
    [
      [0, -9],
      [0.3, -8.8],
      [0.3, -2],
      [0, -1.7],
    ],
    nickel,
    knurl,
    steps,
  )
  ring(
    B,
    p,
    r,
    [
      [0.2, -1.74],
      [0, -0.82],
      [-0.83, 0],
      [-1.11, 0],
      [-1.547, -0.28],
    ],
    aluminium,
    chrome,
    steps,
  )
  disk(B, local(p, 0, 0, 0.61), r - 1.61, 3, sill, bakelite, steps)
  pad(B, local(p, 0, r * 0.766, 1.73), 1.8, 4.1, 1.4, 0.71, 0.34, highlight, pilot, 2)
  imprint(B, local(p, 0.4, -0.32, 1.118), r * 1.63, r * 0.72, txt)
}
export function vents(B, p, w, h, o, hot = false) {
  const r = o.utility ? 7 : o.gt ? h * 0.418 : 10
  const trim = o.lux ? nickel : gunmetal
  pad(B, local(p, 0, 0, -13), w + 4, h + 4, 49, r + 2, 2.4, black, bakelite, 5)
  edge(
    B,
    p,
    w,
    h,
    r,
    [
      [0, -22],
      [0, -3],
      [1, -0.5],
      [2, 0],
      [3, 0],
      [3.8, -0.74],
      [4, -2],
      [4, -14],
    ],
    trim,
    chrome,
  )
  edge(
    B,
    p,
    w - 8.17,
    h - 8.17,
    max(r - 4, 1.84),
    [
      [0, -9],
      [0, -1],
      [0.57, -0.67],
      [1.73, -0.67],
      [2, -1.23],
      [2, -14],
    ],
    seal,
    bakelite,
  )
  face(B, local(p, 0, 0, -11.7), w - 8, h - 8, r - 4, 0x06090a, louver)
  const count = h > 45 ? 6 : 4
  const step = (h - 11) / count
  for (let i = 0; i < count; i++) {
    const t = (i + 0.5 - count / 2) * step
    const side = r <= 6 ? 0 : r * (1 - Math.sqrt(max(0, 1 - (t / (h * 0.5 - 5)) ** 2)))
    const edge = w - 13 - 2 * side
    pad(B, local(p, 0, t, -3.8, -0.184), edge, 2.277, 8, 1, 0.548, 0x26292a, matte, 2)
    if (i === Math.floor(count / 2) - 1 || o.lux)
      B.rod(p(-edge / 2 + 2, t + 0.4, -3.34), p(edge / 2 - 2, t + 0.4, -3.34), 0.48, aluminium, anodized, 4)
  }
  for (let j = -2; j <= 2; j++) {
    B.rod(p(j * w * 0.163, 6 - h / 2, -10), p(j * w * 0.163, h / 2 - 6, -10), 1, seal, matte, 4)
  }
  const latch = local(p, hot ? 0 : w * 0.114, 0, 1.57)
  pad(B, latch, 26, 10.4, 9.6, 3.6, 1.42, gunmetal, anodized, 3)
  pad(B, local(latch, 0, 0.25, 0.72), 21.6, 6, 1.5, 2, 0.49, aluminium, chrome, 3)
  for (let j = -3; j <= 3; j++)
    B.rod(latch(2.48 * j, -1.9, 0.87), latch(2.48 * j, 1.9, 0.87), 0.29, gunmetal, matte, 4)
}
function roundVent(B, p, r, o) {
  disk(B, local(p, 0, 0, -16), r + 6, 32, black, matte, 44)
  ring(
    B,
    p,
    r,
    [
      [5, -22],
      [5, -0.5],
      [4.4, 3.1],
      [1.4, 6],
      [0.7, 6.5],
      [-1, 5],
      [-2, 4],
      [-2, -14],
    ],
    o.lux ? nickel : aluminium,
    chrome,
    54,
  )
  ring(
    B,
    p,
    r,
    [
      [0.9, 6.4],
      [0.6, 6.79],
      [0.2, 6.8],
      [-0.24, 6.5],
    ],
    gunmetal,
    anodized,
    54,
  )
  ring(
    B,
    p,
    r,
    [
      [-3, -12],
      [-3, 2],
      [-4, 4],
      [-6, 5],
      [-9, 4.78],
      [-14, 0],
      [-16, -9],
    ],
    0x202328,
    bakelite,
    50,
  )
  ring(
    B,
    p,
    r,
    [
      [-7.2, 4.71],
      [-7.4, 5.11],
      [-8.1, 5.11],
      [-8.5, 4.71],
    ],
    o.pipe,
    coat,
    48,
  )
  for (let k = 0; k < 13; k++) {
    const d = local(p, 0, 0, -1.5, 0, 0, (tau * k) / 13)
    B.quad(d(6, -0.75, 0.6), d(r - 7, -0.75, 1), d(r - 10, 4.18, -13), d(7, 3.74, -12), gunmetal, matte)
    B.rod(d(8, -0.74, 1), d(r - 11, -0.74, 0.75), 0.764, sill, anodized, 5)
  }
  disk(B, local(p, 0, 0, 2), 10, 11, sill, bakelite, 24)
  disk(B, local(p, 0, 0, 4.2), 7.1, 4, aluminium, chrome, 21)
  disk(B, local(p, 0, 0, 4.71), 5.61, 3, gunmetal, matte, 20)
  B.rod(p(-3.91, 0, 5), p(3.91, 0, 5), 0.77, nickel, chrome, 6)
}

// Joinery and hardware are picked out against the silhouette, where a
// change of car should be immediately apparent in the corner of the eye.
function timepiece(B, p) {
  disk(B, local(p, 0, 0, -2), 28, 61, seal, leather, 44, 3.2)
  ring(
    B,
    p,
    27,
    [
      [-1, -25],
      [1, -8],
      [1.5, -5],
      [1.5, 1],
      [1, 2],
      [-1.2, 2.98],
      [-2.2, 2],
      [-2.91, 0],
      [-2.95, -6],
    ],
    0xcab790,
    chrome,
    49,
  )
  ring(
    B,
    p,
    24,
    [
      [0, -5],
      [0, 0],
      [-0.5, 0.6],
      [-1, 0.45],
      [-1.62, -1],
      [-2, -4],
    ],
    gunmetal,
    anodized,
    47,
  )
  face(B, local(p, 0, 0, -1.54), 46, 46, 23, bone, chronometer, 12)
  disk(B, local(p, 0, 0, 1), 1.7, 4, nickel, chrome, 12)
}
function support(B, p, o, w, h) {
  const r = o.utility ? 9 : 18
  const stem = local(p, 0, -10, -35)
  pad(B, stem, w + 63, h + 144, 167, r, 6, o.utility ? 0x272928 : o.skin, leather, 6, true)
  pad(B, local(stem, 0, 2, 2), w + 54, h + 131, 14, 8, 4.1, black, bakelite, 6)
  for (let d of [-1, 1]) {
    let pillar = local(p, d * (w * 0.5 + 22), -31, -17)
    pad(B, pillar, 18, h + 159, 41, 9, 3.4, gunmetal, anodized, 5, true)
    pad(B, local(pillar, 0, 0, 1), 13, h + 152, 10, 6, 2, seal, matte, 4)
    for (let s of [-1, 1]) {
      const head = local(pillar, 0, s * (h * 0.5 + 58), 2)
      disk(B, head, 4.7, 6, nickel, anodized, 12)
      disk(B, local(head, 0, 0, 0.37), 2.9, 1.6, gunmetal, chrome, 6)
      disk(B, local(head, 0, 0, 0.64), 1.74, 1, seal, matte, 6)
    }
  }
}
function centre(B, o) {
  const { utility, high, gt, lux, small } = o
  const x = 371 + (high ? 21 : 0),
    y = high ? -347 : gt ? -362 : lux ? -341 : o.estate ? -377 : -337,
    z = high ? -615 : -638
  const p = anchor(x, y, z, high ? -0.215 : -0.27, -0.147)
  const w = high ? 256 : small ? 204 : o.id === 7 ? 294 : lux ? 261 : 235
  const h = high ? 137 : small ? 103 : o.id === 7 ? 103 : lux ? 105 : 102
  // Wrap the display around to face the driver's seat. The actual
  // road map and clock sit behind a slim smoked anodised bezel.
  const r = utility ? 11 : gt ? 21 : 16,
    top = h / 2
  if (high) support(B, p, o, w, h)
  pad(B, local(p, 0, -76, -22), w + 39, h + 194, 167, r + 5, 6, o.skin, leather)
  pad(B, local(p, 0, 1, -4), w + 31, h + 35, 81, r, 5, black, bakelite)
  edge(
    B,
    p,
    w + 30,
    h + 34,
    r,
    [
      [0, -13],
      [0, -5],
      [0.5, -4],
      [1.8, -3],
      [5, -3],
      [6.2, -4],
      [6.9, -6],
    ],
    lux ? nickel : aluminium,
    chrome,
  )
  pad(B, p, w + 17, h + 21, 13, r - 6, 2.5, black, bakelite)
  face(B, local(p, 0, 1, 0.272), w, h, r - 8, 0xffffff, map, 8)
  if (lux || o.estate) {
    const seat = local(p, 0, top + 43, -8)
    pad(B, local(seat, 0, -3, -14), w + 21, 64, 149, 27, 5, o.skin, leather, 7, true)
    for (let s of [-1, 1]) vents(B, local(seat, s * (w * 0.25 + 19), 0, -3), w * 0.5 - 34, 40, o)
    timepiece(B, seat)
  } else if (o.id === 5 || small) {
    const spacing = small ? 47 : 61
    for (let s of [-1, 1]) roundVent(B, local(p, s * spacing, top + 51, -22), small ? 32 : 37, o)
  } else if (o.id === 7) {
    const spine = local(p, 0, top + 37, -20)
    pad(B, local(spine, 0, 0, -8), w + 6, 42, 128, 10, 3, o.skin, twill)
    for (let s of [-1, 1]) {
      vents(B, local(spine, s * (w * 0.25 + 1), 2, 0), w * 0.5 - 5, 29, o)
      welt(B, [spine(s * 6, -14, -0.4), spine(s * 138, -14, -0.4)], 0.96, o.lit, pilot, 5)
    }
  } else {
    vents(B, local(p, 0, top + 36, -12), w + 13, high ? 43 : 39, o, true)
  }
  const shelf = local(p, 0, -top - 45, 1.29)
  pad(B, shelf, w + 28, 52, 53, 9, 2.6, o.fillet, o.grain, 6)
  pad(B, local(shelf, 0, 3, 3), w - 42, 31.6, 13, 5, 1.243, 0x141618, bakelite)
  for (let s of [-1, 1]) knob(B, local(shelf, s * (w * 0.5 - 11), 2, 14), 16, s < 0 ? 'VOL' : 'TUNE', o.lit)
  const keys = ['MEDIA', 'HOME', 'hazard', 'MAP', 'BACK']
  const size = (w - 66) / keys.length
  for (let j = -2; j <= 2; j++)
    button(
      B,
      local(shelf, j * size, 4, 5.71),
      size - 1.67,
      23,
      keys[j + 2],
      seal,
      j === 0 ? 0xfa3f28 : bone,
    )
  // Lower bank. Aluminium wheels for temperature, blower and demist,
  // individual markers sit just above the visible return on each drum.
  const lower = local(shelf, 0, -74, 4)
  pad(B, lower, w + 18, 85, 78, 18, 6, sill, leather)
  for (let i = -1; i <= 1; i++) {
    const dial = local(lower, 79 * i, 3, 24)
    knob(B, dial, i === 0 ? 21 : 25, ['TEMP', 'fan', 'AUTO'][i + 1], i < 0 ? 0x6fb7e8 : 0xd7eee7)
    const R = i === 0 ? 26 : 31
    for (let j = -11; j <= 11; j++) {
      const a = j * 0.171
      const col = i === -1 ? (j < 0 ? 0x366dd3 : 0xe94d30) : aluminium
      B.rod(
        dial(R * sin(a), R * cos(a), -23),
        dial((R + 3.56) * sin(a), (R + 3.56) * cos(a), -23),
        0.624,
        col,
        j === 0 ? pilot : matte,
        4,
      )
    }
  }
  for (let i = -2; i <= 2; i++)
    button(B, local(lower, i * 39, -52, 3), 37.1, 19.4, ['defrost', 'REAR', 'OFF', 'SYNC', 'A/C'][i + 2])
}
// A single ruled upper deck carries the speaker, fresh-air grille,
// drop seam above the glove box, bolsters and door-to-door fillet.
export function instrumentPanel(B, o) {
  const x0 = -521,
    x1 = 1269
  const X = seq(87, x0, x1)
  const crest = [-254, -251, -278, -253, -262, -267, -244, -248][o.id]
  const soft = o.lux || o.gt
  const front = (x) => {
    const y = (x - 366) / 907
    const bend = (o.high ? 109 : 136) * y ** 4
    const behind = 1 / (1 + (x / 216) ** 10)
    return -692 + bend - 67 * behind - (x < 566 && x > 190 ? 36 * max(0, 1 - ((x - 378) / 190) ** 2) : 0)
  }
  const crown = (x) =>
    crest - 33 * ((x - 344) / 902) ** 2 + (o.utility ? 3.7 : 11) * Math.exp(-(((x - 852) / 276) ** 2))
  const lip = (x, k) => {
    const [a, y, z] = k
    const q = (x - 366) / 907
    return [x, crown(x) + y * (1 + q * q * 0.058), mix(-1147 + q * q * 147, front(x), a) + z]
  }
  const shape = [
    [0, -76, 0],
    [0.11, -66, 0],
    [0.26, -55, 0],
    [0.37, -43, 0],
    [0.47, -32, 0],
    [0.58, -21, 0],
    [0.682, -12, 0],
    [0.786, -4, 0],
    [0.861, -1.5, 0],
    [0.92, -1, 0],
    [0.963, -3.4, 0],
    [0.99, -8, 0],
    [1, -15, 0],
    [1, -26, 3],
    [1, -39, 3.96],
    [1, -68, 3],
    [1, -81, 1],
    [1, -89, -4],
    [1, -91, -11],
  ]
  B.patch(X, shape, lip, o.skin, leather)
  const run = (k, a = x0, b = x1) => seq(60, a, b).map((x) => lip(x, k))
  for (let k of [
    [0.45, -32.1, 0.23],
    [0.891, 0.129, 0.12],
    [1, -84, 0.89],
  ]) {
    welt(B, run(k), 1.49, black, matte, 5)
  }
  if (!o.utility) {
    stitch(B, run([0.879, 0.311, 0]), 0.566, o.thread, cotton, 5.98)
    stitch(B, run([0.905, 0.391, 0]), 0.566, o.thread, cotton, 5.98)
  }
  B.patch(
    X,
    [
      [1, -86, -13],
      [1, -104, -9],
      [1, -178, -9],
      [1, -183, -11],
      [1, -242, -9],
      [1, -298, -16],
      [0.89, -342, 0],
      [0.72, -389, 0],
      [0.51, -407, 0],
      [0.41, -414, 0],
    ],
    lip,
    seal,
    matte,
  )
  B.patch(
    X,
    [
      [1, -94, -7],
      [1, -92, -2],
      [1, -94, 3],
      [1, -103, 6],
      [1, -157, 6],
      [1, -164, 1],
      [1, -164, -3],
    ],
    lip,
    o.fillet,
    o.grain,
  )
  B.patch(
    X,
    [
      [1, -164, -9],
      [1, -163, -1],
      [1, -164, 3],
      [1, -166, 5],
      [1, -169, 4],
      [1, -171, -8],
    ],
    lip,
    o.lux ? nickel : gunmetal,
    anodized,
  )
  welt(B, run([1, -159, 4]), 1.29, o.lit, pilot, 5)
  const sideL = anchor(-347, -363, front(-347) + 30, -0.152, 0.335)
  const sideR = anchor(1145, -363, front(1145) + 33, -0.152, -0.385)
  for (const vent of [sideL, sideR]) {
    if (o.id === 5 || o.small) roundVent(B, vent, 45, o)
    else if (o.id === 7) vents(B, vent, 123, 37, o)
    else vents(B, vent, o.high ? 113 : 126, o.high ? 61 : 51, o)
  }
  for (let i = 0; i < 2; i++) {
    const x = 93 + i * 533
    const p = anchor(x, crown(x) - 34, -962, -1.416, i ? -0.027 : 0.027)
    pad(B, p, 392, 27, 18, 12, 1.4, seal, matte, 4)
    face(B, local(p, 0, 0, 0.248), 380, 17, 8, black, mesh, 4)
    for (let k = -1; k <= 1; k++)
      B.rod(p(-172, k * 6, 0.47), p(172, k * 6, 0.47), 1.191, gunmetal, matte, 5)
  }
  for (const s of [-1, 1]) {
    const x = 371 + s * 746
    pad(B, anchor(x, crown(x) - 10, -837, -1.43, -0.16 * s), 128, 81, 23, 34, 3.6, seal, mesh, 8)
  }
  // The lock seam, latch and release are slightly deeper at the ends.
  if (o.high) {
    // Slip-resistant assist handle and its two recessed anchors.
    const p = anchor(807, crown(816) - 47, front(816) + 21, -0.066, -0.138)
    for (let s of [-1, 1]) {
      const shoe = local(p, s * 182, 0, 5)
      pad(B, shoe, 63, 71, 41, 17, 5, seal, leather, 6, true)
      pad(B, local(shoe, 0, 0, 4), 46, 58, 18, 12, 5, gunmetal, anodized, 6)
      for (let y of [-18, 18]) disk(B, local(shoe, 0, y, 6), 4.5, 5, aluminium, chrome, 6)
    }
    const V = seq(37, -1, 1)
    const rail = (t, r = 0) => p(184 * t, 5 * (1 - t * t) + r, 6 + 49 * Math.sqrt(max(0, 1 - t ** 12)))
    welt(
      B,
      V.map((t) => rail(t)),
      15.47,
      o.seat,
      leather,
      16,
    )
    welt(
      B,
      V.map((t) => rail(t, 12.7)),
      3.37,
      o.pipe,
      leather,
      9,
    )
    for (let i of [-1, 1]) {
      const post = local(p, i * 152, 2, 55)
      disk(B, local(post, 0, 0, 0, 0, (i * PI) / 2), 16.44, 12, gunmetal, anodized, 21)
    }
  }
  const glove = anchor(834, -533, front(816) + 6, -0.127, -0.121)
  pad(B, glove, 585, 185, 98, 26, 6.1, seal, matte)
  pad(B, local(glove, 0, -2, 3), 574, 177, 12, 22, 4.8, o.seat, leather)
  pad(B, local(glove, 0, 48, 7), 152, 34, 14, 13, 4, black, matte)
  pad(B, local(glove, -5, 54, 10), 137, 16, 9, 6, 2, aluminium, chrome)
  disk(B, local(glove, 62, 50, 12), 10, 5, gunmetal, anodized)
  B.rod(glove(58, 50, 12.4), glove(66, 50, 12.4), 0.7, black)
  const script = anchor(831, crown(831) - 125, front(831) + 12, 0.03, -0.135)
  imprint(B, script, 126, 35, 'badge', o.lux ? 0xe2bf77 : bone)
  const start = anchor(226, -414, -658, -0.23, -0.093)
  disk(B, start, 22, 90, gunmetal, anodized)
  disk(B, local(start, 0, 0, 2), 18, 5, aluminium, chrome)
  disk(B, local(start, 0, 0, 4.1), 15.6, 5.1, o.gt ? 0x83191b : black, bakelite)
  imprint(B, local(start, 0, 4, 4.5), 24, 9, 'START')
  imprint(B, local(start, 0, -3, 4.5), 23, 9, 'ENGINE')
  centre(B, o)
  binnacle(B, o)
}
