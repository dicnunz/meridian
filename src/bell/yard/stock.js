// Scale model pieces. The zero line is the upper face of the table.
// The wheel flanges are spaced for the rails used by every segment.
import { PI, tau, C, M, blade, circle, stud, disc, deck, jewel, plate, arc } from '../iron.js'
import { bevel, pivot, pipe, pathOf, turned, patch } from '../../craft.js'
import { pitch, bench, height, half, slot, radius, span, cells } from './track.js'
import { grip, panel, moulding } from '../market/fixture.js'
import { hallPt } from '../market/address.js'
import { print } from '../press.js'
const { sin, cos } = Math
const wood = 0x713c26,
  maple = 0xa96537,
  claret = 0x8f362e,
  jade = 0x155644,
  dark = 0x142323,
  walnut = 0x432118,
  lime = 0x82a961,
  turquoise = 0x308576,
  ivory = 0xffdf98,
  chimney = 0x24232a,
  red = 0xd14421
const gauge = 0.047
const marker = 138,
  steel = 139,
  socket = 140,
  signal = 141,
  waypoint = 142,
  pin = 143
export const rail = 0.071
export function rails(B, curve = false, start = -radius, length = pitch) {
  const m = curve ? 9 : 1
  const at = (i, w, y) => {
    const t = i * half,
      r = radius - w
    return curve ? [-radius + r * sin(t), y, radius - r * cos(t)] : [start + length * i, y, w]
  }
  const n = curve ? 5 : Math.round(length * 15)
  for (let j = 0; j < n; j++) {
    const f = (j + 0.5) / n
    B.beam(at(f, -0.082, 0.043), at(f, 0.082, 0.043), 0.031, wood, M.wood)
    for (let w of [-gauge, gauge]) B.box(...at(f, w, 0.058), 0.028, 0.006, 0.028, C.copper, M.brass)
  }
  for (let w of [-gauge, gauge]) {
    for (let j = 0; j < m; j++)
      B.beam(at(j / m, w, 0.063), at((j + 1) / m, w, 0.063), 0.014, C.steel, steel)
    if (w < 0) continue
    if (curve)
      pipe(
        B,
        pathOf(13, (t) => at(t, 0, 0.052)),
        0.012,
        ivory,
        marker,
        4,
      )
    else B.box(start + length * 0.5, 0.054, 0, length, 0.014, 0.025, ivory, marker)
  }
}
function ground(B) {
  B.box(0, 0.011, 0, pitch - 0.008, 0.022, pitch - 0.008, 0x423128, M.iron)
  B.box(0, 0.023, 0, pitch - 0.019, 0.004, pitch - 0.019, 0x193936, M.iron)
  for (let k of [-1, 1])
    for (let l of [-1, 1]) {
      B.tube(k * 0.183, 0.025, l * 0.183, 0.012, 0.005, C.brass, M.brass, 6)
    }
}
function plateRail(B, bend) {
  // Turntables clear the neighbouring bases as they spin. Only the
  // short overhang of each rail sweeps beyond the socket.
  B.tube(0, 0.023, 0, 0.205, 0.01, antique, M.brass, 32)
  B.tube(0, 0.033, 0, 0.197, 0.003, 0x335250, socket, 32)
  B.tube(0, 0.036, 0, 0.178, 0.001, 0x252d30, M.iron, 28)
  for (let k = 0; k < 14; k++) {
    const a = ((k + 0.5) * tau) / 14
    B.tube(0.187 * cos(a), 0.036, 0.187 * sin(a), 0.006, 0.003, C.brass, M.brass, 5)
  }
  rails(B, bend)
}
const antique = 0xbb8b55
function gate(B, source) {
  const len = 0.589
  B.box(0.5 * len, 0.018, 0, len, 0.033, 0.371, jade, M.iron)
  rails(B, false, 0, len - 0.003)
  B.box(0.58, 0.078, 0, 0.03, 0.084, 0.247, red, M.paint)
  for (let k of [-1, 1]) {
    B.box(0.558, 0.071, 0.083 * k, 0.105, 0.031, 0.037, chimney, M.iron)
    B.box(0.276, 0.041, 0.168 * k, 0.518, 0.032, 0.013, ivory, M.brass)
  }
  B.tube(0.18, 0.051, -0.131, 0.014, 0.209, C.copper, M.brass, 9)
  B.box(0.184, 0.23, -0.129, 0.046, 0.096, 0.041, chimney, M.iron)
  jewel(B, 0.167, 0.244, -0.105, 0.019, 0.02, source ? red : lime, signal, 8, 4)
  B.box(0.171, 0.266, -0.116, 0.064, 0.015, 0.074, chimney, M.steel)
  if (!source) {
    // A waiting shelter beside the outbound platform, with a lit
    // line of lamps hung under its copper canopy.
    B.box(0.388, 0.074, -0.136, 0.319, 0.081, 0.056, wood, M.wood)
    for (let x of [0.256, 0.509]) B.tube(x, 0.037, -0.132, 0.013, 0.173, ivy, M.iron, 6)
    B.box(0.393, 0.213, -0.127, 0.368, 0.033, 0.132, 0x11604c, M.ceramic)
    B.box(0.393, 0.217, -0.067, 0.376, 0.013, 0.018, C.brass, M.brass)
    B.box(0.393, 0.192, -0.098, 0.313, 0.012, 0.021, C.lamp, M.lamp)
    B.box(0.379, 0.129, -0.131, 0.231, 0.076, 0.011, walnut, M.wood)
    print(B, 0.38, 0.129, -0.119, 0.222, 0.058, 'platform', true)
  }
}
const ivy = 0x23725f
function wheel(B, x, y, v, r, side, spokes) {
  circle(B, x, y, v, r * 0.92, r * 0.197, 0.013, C.black, M.iron, 14)
  disc(B, x, y, v + side * 0.005, r * 0.921, spokes ? claret : dark, M.steel, 14)
  circle(B, x, y, v + side * 0.007, r * 0.852, r * 0.101, 0.008, brass, M.brass, 14)
  if (spokes)
    for (let i = 0; i < 8; i++) {
      const t = (i * tau) / 8
      blade(
        B,
        [x, y, v + side * 0.009],
        [x + cos(t) * r * 0.778, y + sin(t) * r * 0.778, v + side * 0.009],
        0.0043,
        0.0034,
        red,
        M.paint,
      )
    }
  stud(B, x, y, v + side * 0.012, r * 0.223)
}
const brass = C.brass
function frame(B, engine) {
  const a = engine ? 0.13 : 0.086
  B.box(0, 0.068, 0, a * 2, 0.021, 0.118, engine ? red : dark, M.paint)
  for (let k of [-1, 1]) {
    B.box(a * k, 0.057, 0, 0.017, 0.029, 0.143, red, M.paint)
    B.box((a + 0.009) * k, 0.056, 0, 0.022, 0.013, 0.032, chimney, M.iron)
    B.box(0.0, 0.075, 0.061 * k, 0.231 - (engine ? 0 : 0.061), 0.006, 0.009, C.brass, M.brass)
    for (let s of [-1, 1]) B.box((a + 0.008) * k, 0.054, s * 0.041, 0.019, 0.014, 0.017, C.black, M.rubber)
    if (engine) {
      wheel(B, 0.106, 0.021, 0.047 * k, 0.021, k, false)
      B.box(0.086, 0.05, 0.064 * k, 0.056, 0.018, 0.008, C.brass, M.brass)
    } else {
      for (let x of [-0.051, 0.051]) wheel(B, x, 0.027, 0.047 * k, 0.026, k, false)
    }
  }
}
function axle(B) {
  for (let k of [-1, 1]) wheel(B, 0, 0, 0.047 * k, 0.0348, k, true)
}
function rod(B) {
  for (let k of [-1, 1]) {
    B.beam([-0.092, 0, 0.068 * k], [0.091, 0, 0.068 * k], 0.008, C.steel, M.steel)
    for (let x of [-0.089, -0.018, 0.053]) stud(B, x, 0, 0.069 * k, 0.006)
  }
}
function link(B) {
  B.box(0, 0, 0, 0.154, 0.009, 0.017, chimney, M.iron)
  B.box(0, 0.006, 0, 0.104, 0.004, 0.011, C.copper, M.brass)
}
function engine(B) {
  frame(B, true)
  B.box(-0.078, 0.123, 0, 0.094, 0.102, 0.129, ivy, M.iron)
  B.box(-0.078, 0.167, 0, 0.081, 0.061, 0.14, chimney, M.rubber)
  for (let x of [-0.115, -0.038]) {
    for (let k of [-1, 1]) B.box(x, 0.158, 0.068 * k, 0.012, 0.083, 0.011, red, M.paint)
  }
  for (let k of [-1, 1]) {
    B.box(-0.074, 0.166, k * 0.072, 0.052, 0.046, 0.004, C.lamp, M.lamp)
    B.box(-0.077, 0.168, k * 0.074, 0.005, 0.049, 0.003, brass, M.brass)
    B.box(-0.072, 0.11, k * 0.067, 0.077, 0.026, 0.007, C.copper, M.brass)
    B.beam([-0.006, 0.168, k * 0.047], [0.091, 0.167, k * 0.047], 0.005, C.brass, M.brass)
  }
  bevel(B, -0.081, 0.204, 0, 0.132, 0.029, 0.171, 0.012, jade, M.ceramic, { coarse: true })
  B.box(-0.081, 0.193, 0, 0.129, 0.007, 0.172, C.brass, M.brass)
  pivot(B, 0.017, 0.125, 0, half, () => {
    circle(B, 0, 0, 0.014, 0.028, 0.047, 0.151, chimney, M.steel, 14)
    for (let z of [-0.03, 0.044, 0.089]) circle(B, 0, 0, z, 0.051, 0.006, 0.009, brass, M.brass, 14)
    disc(B, 0, 0, 0.093, 0.049, dark, M.iron, 14)
    circle(B, 0, 0, 0.095, 0.038, 0.006, 0.009, C.copper, M.brass, 12)
    stud(B, 0, 0, 0.104, 0.011)
  })
  turned(
    B,
    0.074,
    0.172,
    0,
    [
      [0.021, 0],
      [0.012, 0.011],
      [0.014, 0.038],
      [0.031, 0.059],
      [0.028, 0.067],
      [0.021, 0.071],
      [0.016, 0.059],
    ],
    chimney,
    M.iron,
    10,
  )
  B.tube(0.074, 0.232, 0, 0.032, 0.007, brass, M.brass, 10)
  B.tube(0.074, 0.241, 0, 0.017, 0.001, dark, M.rubber, 10)
  B.tube(0.003, 0.168, 0, 0.02, 0.021, C.copper, M.brass, 10)
  jewel(B, 0.004, 0.191, 0, 0.021, 0.014, brass, M.brass, 8, 4)
  B.box(0.116, 0.181, 0, 0.023, 0.031, 0.034, C.copper, M.brass)
  jewel(B, 0.128, 0.183, 0, 0.014, 0.014, C.lamp, M.bulb, 9, 4)
}
function tender(B) {
  frame(B, false)
  B.box(0, 0.105, 0, 0.164, 0.061, 0.122, 0x9e2921, M.paint)
  B.box(0, 0.133, 0, 0.171, 0.01, 0.128, C.brass, M.brass)
  B.box(0, 0.139, 0, 0.153, 0.009, 0.116, chimney, M.iron)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 6; i++)
      jewel(
        B,
        (i - 2.553) * 0.022,
        0.146 + 0.009 * sin(i * 7.71 + j * 0.93),
        (j - 1.5) * 0.027,
        0.019,
        0.014,
        C.black,
        M.rubber,
        5,
        2,
      )
  for (let k of [-1, 1]) B.box(0.0, 0.101, 0.062 * k, 0.077, 0.029, 0.005, ivory, M.iron)
}
export const engines = {
  ground,
  straight: (B) => plateRail(B, false),
  curve: (B) => plateRail(B, true),
  arrive: (B) => gate(B, false),
  depart: (B) => gate(B, true),
  engine,
  axle,
  rod,
  link,
  tender,
}
