import { outerTrim } from './planting.js'
import { swingBench } from './veranda.js'
import { atDoor, labelCottage } from './doorplate.js'
import { housePaint, additions } from './village.js'
import { ground, wrap } from './land.js'
import { residence, rise, startStair, endStair, insideRail } from './residence.js'
const cream = 0xeae5d7,
  iron = 0x43514c,
  walnut = 0x714836,
  sill = 0xbab4a9
const lining = [0xe9ddc9, 0xdfd7cc, 0xd5dedc, 0xe4d9c4, 0xcad4c4, 0xdedacb]

function facade(B, h, level, back, paint) {
  const sign = back ? -1 : 1,
    z = sign * 4.4,
    base = 0.06 + level * rise
  const height = level ? h - 0.06 - rise : rise
  function panel(x, y, w, l) {
    B.box(x, base + y, z, w, l, 0.194, paint.wall, 4)
    B.box(x, base + y, z - sign * 0.103, w, l, 0.018, lining[paint.paper], 58)
  }
  // The entrance is on the street side at ground level only.
  const entrance = !back && level === 0
  if (entrance) {
    panel(0, (height + 2.494) * 0.5, 1.856, height - 2.494)
    B.box(0, base + 2.54, 4.437, 2.11, 0.127, 0.267, cream)
    B.box(0, base + 0.021, 4.406, 1.928, 0.046, 0.383, iron, 14)
  } else panel(0, height * 0.5, 1.856, height)
  for (const s of [-1, 1]) {
    const center = s * 3.36
    const edge = 2.48
    if (entrance) B.box(s * 0.996, 1.307, 4.421, 0.142, 2.518, 0.251, cream)
    panel(s * (0.928 + edge) * 0.5, height * 0.5, edge - 0.928, height)
    panel(s * 4.87, height * 0.5, 1.26, height)
    panel(center, 0.421, 1.76, 0.842)
    panel(center, (height + 2.472) * 0.5, 1.76, height - 2.472)
    B.box(center, base + 0.842, z, 1.964, 0.116, 0.376, cream)
    B.box(center, base + 2.469, z, 1.967, 0.11, 0.297, cream)
    B.box(center, base + 1.65, z, 1.784, 0.061, 0.092, cream)
    B.box(center, base + 1.65, z, 0.061, 1.692, 0.116, cream)
    for (const d of [-1, 1]) B.box(center + 0.862 * d, base + 1.654, z, 0.104, 1.633, 0.253, cream)
  }
}

function sidePanel(B, home, h, s, level, paint) {
  const height = level ? h - 0.06 - rise : rise
  const x = s * 5.402,
    base = 0.06 + level * rise
  const plain = home.style % 3 === 1 && s === (home.style & 8 ? -1 : 1) * home.side
  function panel(z, y, w, l) {
    B.box(x, base + y, z, 0.193, l, w, paint.wall, 4)
    B.box(x - 0.101 * s, base + y, z, 0.017, l, w, lining[paint.paper], 58)
  }
  if (plain && !level) {
    panel(0, height * 0.5, 8.69, height)
    return
  }
  for (const t of [-1, 1]) {
    let center = 2.25 * t
    panel(t * 3.673, height * 0.5, 1.326, height)
    panel(center, 0.441, 1.524, 0.882)
    panel(center, (height + 2.46) * 0.5, 1.524, height - 2.46)
    B.box(x, base + 0.88, center, 0.378, 0.105, 1.766, sill)
    B.box(x, base + 2.437, center, 0.285, 0.093, 1.766, cream)
    B.box(x, base + 1.666, center, 0.141, 1.61, 0.056, cream)
    B.box(x, base + 1.666, center, 0.104, 0.053, 1.56, cream)
    for (const n of [-1, 1]) B.box(x, base + 1.663, center + n * 0.724, 0.262, 1.608, 0.079, cream)
  }
  panel(0, height * 0.5, 2.98, height)
}
function floorplates(B, home, h) {
  const base = 0.06
  const floor = home.style & 2 ? 0xab8465 : 0xbb9971
  B.box(0, base * 0.5, 0, 10.92, base, 8.95, floor, 50 + (home.style & 3))
  B.box(0, h - 0.071, 0, 10.956, 0.145, 8.979, 0xe7decd, 58)
  if (!home.tall) return
  const v = rise + base - 0.099
  const half = (5.36 - insideRail) * 0.5
  const x = home.hand * (insideRail + half)
  function plate(x, z, w, d) {
    B.box(x, v - 0.011, z, w, 0.176, d, 0xf1e9da, 58)
    B.box(x, v + 0.09, z, w, 0.019, d, floor, 52)
  }
  plate(-home.hand * half, 0, 10.72 - 2 * half, 8.71)
  plate(x, (4.355 + startStair) * 0.5, half * 2, 4.355 - startStair)
  plate(x, (endStair - 4.355) * 0.5, half * 2, 4.355 + endStair)
}
// Every address uses an outer shell. Details that cannot be seen past
// the garden are built and discarded independently by the indoor stream.
export function cottage(B, a, detail, gable) {
  const start = B.p.length,
    home = residence(a),
    paint = housePaint(a)
  paint.paper = home.colour % 6
  const h = home.tall ? 6.7 : 3.45
  B.origin(a.x, home.floor - 0.06, a.z, -a.side * Math.PI * 0.5)
  B.box(0, -1.3, 0, 11, 2.6, 9, 0x7e7d77, 61)
  B.block(0, -1.3, 0, 11, 2.6, 9)
  if (detail) {
    B.shelter(11, h, 9)
    floorplates(B, home, h)
    entry(B, home.style)
    for (let level = 0; level <= (home.tall ? 1 : 0); level++) {
      facade(B, h, level, false, paint)
      facade(B, h, level, true, paint)
      for (let sign of [-1, 1]) sidePanel(B, home, h, sign, level, paint)
    }
    for (let s of [-1, 1]) {
      B.block(s * 5.394, h * 0.5, 0, 0.24, h, 9)
      B.block(s * 3.178, h * 0.5, 4.4, 4.644, h, 0.21)
      for (let k of [-1, 1]) B.box(5.5 * s, h * 0.5, k * 4.5, 0.22, h, 0.212, cream)
      B.box(0, h - 0.04, s * 4.56, 11.16, 0.26, 0.22, cream)
      B.box(s * 4.46, 1.41, 6.43, 0.19, 2.88, 0.19, cream)
      B.block(s * 4.46, 1.41, 6.43, 0.19, 2.88, 0.19)
    }
    B.block(0, h * 0.5, -4.4, 11, h, 0.21)
    if (home.tall) B.block(0, 5.06, 4.4, 2.13, 3.26, 0.21)
  } else {
    B.box(0, h * 0.5, 0, 11, h, 9, paint.wall, 4)
    B.box(0, 1.283, 4.562, 1.801, 2.498, 0.13, iron)
    for (let s of [-1, 1])
      for (let level = 0; level <= (home.tall ? 1 : 0); level++)
        for (let k of [-1, 1])
          B.box(s * 3.36, 1.711 + level * rise, 4.54 * k, 1.75, 1.68, 0.125, 0x41555b, 5)
  }
  gable(B, 11, h, 9, paint.peak, paint.wall, false, paint.roof)
  B.box(-4.82, h + 1.39, 0, 0.82, 3.45, 1.13, 0x825646, 60)
  additions(B, a, detail, h)
  if (!detail) return
  atDoor(B)
  swingBench(B, home)
  outerTrim(B, home, h, paint.peak)
  B.box(0, 2.97, 5.68, 9.8, 0.18, 2.65, paint.roof, 2)
  B.box(0, -0.19, 5.55, 9.5, 0.38, 2.25, walnut, 50)
  B.block(0, -0.19, 5.55, 9.5, 0.38, 2.25)
  for (let j = 0; j < 4; j++) {
    const y = -0.155 * j - 0.083,
      z = 6.89 + j * 0.392
    B.box(0, y, z, 2.63, 0.176, 0.412, walnut, 52)
    B.block(0, y, z, 2.63, 0.176, 0.412)
  }
  labelCottage(B, start, home)
}

// A pair of timber pocket doors, including recessed handles on each side.
// Material 92–95 marks a sliding part for the shared building shader.
function entry(B, k) {
  const wood = [0x5d3b28, 0x724839, 0x6f4531, 0x715641][k & 3]
  for (let sign of [-1, 1]) {
    const u = 0.467 * sign
    B.box(u, 1.313, 4.414, 0.927, 2.451, 0.112, wood, 92)
    for (let d of [-1, 1]) {
      for (let s of [-1, 1]) B.box(u + s * 0.379, 1.323, 4.418 + d * 0.062, 0.123, 2.371, 0.048, wood, 92)
      for (let y of [0.181, 0.97, 2.433]) B.box(u, y, 4.418 + d * 0.063, 0.721, 0.137, 0.046, wood, 92)
      B.box(u, 1.72, 4.418 + d * 0.069, 0.624, 1.183, 0.021, 0x596a75, 94)
      B.box(u, 1.716, 4.418 + d * 0.083, 0.038, 1.248, 0.027, wood, 92)
      B.box(u, 1.868, 4.418 + d * 0.083, 0.69, 0.038, 0.024, wood, 92)
      B.box(u * 0.327, 1.236, 4.417 + d * 0.093, 0.124, 0.319, 0.027, iron, 93)
      B.box(u * 0.327, 1.237, 4.417 + d * 0.119, 0.057, 0.232, 0.068, 0x9f7842, 93)
      B.box(u, 0.533, 4.418 + d * 0.061, 0.574, 0.502, 0.044, 0x9b6846, 92)
    }
  }
}
