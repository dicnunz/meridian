import { subdivision } from './ribbon/town.js'
import { raiseMill, nameBoards } from './mill/granary.js'
import { hamlet } from './mill/plan.js'
import { millPlots } from './mill/plots.js'
import { building } from './counties/shell.js'
import { blockBook } from './counties/outline.js'
import { gardenWalk, gardenRail } from './downtown/skywalk.js'
import { concourses } from './cityPlans.js'
import { crests, capital } from './downtown/capitals.js'
import { townBuildings } from './counties/shell.js'
import { valance, readingRoom, housewares, china } from './homelife.js'
import { atlas } from './transportUV.js'
import { glasswater } from './spans.js'
import { furniture } from './alderWalk.js'
import { buildRow } from './doorplate.js'
import { cottage } from './cottage.js'
import { radioBase } from './kestrel.js'
import { Batch } from './batch.js'
import { District } from './downtown/envelope.js'
import { kitchenGarden } from './potager.js'
import { pegs } from './linen.js'
import { pumpHouse } from './pump.js'
import { pavilion } from './pavilion.js'
import { display } from './produce.js'
import { avenue } from './avenue.js'
import { redbricks } from './downtown/brick.js'
import { commons, greens } from './commons.js'
import { highrise } from './skyline.js'
import { housePaint, additions } from './village.js'
import { address } from './parcels.js'
import { crockery } from './pastry.js'
import { cafes } from './roastery.js'
import { stands } from './stadium.js'
import { village } from './ballpark.js'
import { paddock } from './range.js'
import { openWindow, porch, estateRoom, gate, equipment, loft } from './farm.js'
import { blocksOf, townSeed, urban, X, Z, ground, homeZ, shift, mod, floor } from './land.js'
import { promenade } from './civic.js'
import { install } from './elevatorShaft.js'

const cream = 0xeee7d7,
  roof = 0x4a5155,
  wood = 0x938775,
  glass = 0x263b4a
function gable(B, w, h, d, peak, col, metal = false, cap = roof) {
  let o = w * 0.5,
    q = d * 0.5
  for (let k of [-1, 1]) {
    B.quad([-o, h, q * k], [o, h, q * k], [0, h + peak, q * k], [0, h + peak, q * k], col, 4, w, peak, 0.91)
    B.quad(
      [0, h + peak + 0.12, -q - 0.52],
      [0, h + peak + 0.12, q + 0.52],
      [k * (o + 0.46), h - 0.09, q + 0.52],
      [k * (o + 0.46), h - 0.09, -q - 0.52],
      metal ? 0x747a80 : cap,
      metal ? 9 : 2,
      d,
      Math.hypot(o, peak),
      k > 0 ? 1.18 : 0.88,
    )
    for (let t of [-1, 1])
      B.beam([0, h + peak + 0.09, (q + 0.52) * t], [k * (o + 0.46), h - 0.09, (q + 0.52) * t], 0.19, cream)
    B.box(k * (o + 0.4), h - 0.17, 0, 0.18, 0.24, d + 1, cream)
  }
}
function barn(B, a, b, detail) {
  let y = ground(a, b) + 0.58
  B.origin(a, y, b)
  B.shelter(15, 7.2, 21)
  let red = 0x9d3828
  B.box(0, -1.45, 0, 15, 2.9, 21, 0x91887c, 64)
  B.block(0, -1.45, 0, 15, 2.9, 21)
  for (let k of [-1, 1]) {
    openWindow(B, k, 7, red, true)
    B.block(7.4 * k, 3.5, 0, 0.2, 7, 21)
    B.box(5 * k, 3.5, 10.5, 5, 7, 0.22, red, 9)
    B.block(5 * k, 3.5, 10.5, 5, 7, 0.22)
    for (let t of [-1, 1]) B.box(7.52 * k, 3.5, t * 10.5, 0.32, 7.1, 0.32, cream)
    B.box(2.5 * k, 2.5, 10.69, 0.23, 5.1, 0.22, cream)
    for (let t of [-1, 1]) {
      let x = k * 4.58
      B.beam([x - 1.84 * t, 0.21, 10.88], [x + 1.84 * t, 4.76, 10.88], 0.18, cream)
    }
    B.box(k * 4.58, 2.5, 10.72, 3.75, 4.98, 0.18, 0x91291d, 9)
  }
  B.box(0, 3.5, -10.5, 15, 7, 0.2, red, 9)
  B.block(0, 3.5, -10.5, 15, 7, 0.2)
  B.box(0, 6, 10.5, 5, 2, 0.2, red, 9)
  B.box(0, 5.04, 10.74, 14, 0.21, 0.17, cream)
  B.box(0, 7, 10.66, 15, 0.19, 0.21, cream)
  B.box(0, 8.32, 10.66, 1.93, 1.93, 0.13, cream)
  B.box(0, 8.32, 10.75, 1.61, 1.61, 0.1, glass, 5)
  B.box(0, 8.32, 10.82, 0.09, 1.61, 0.1, cream)
  B.box(0, 8.32, 10.82, 1.61, 0.09, 0.1, cream)
  gable(B, 15, 7, 21, 4.6, red, true)
  if (detail) loft(B)
  // A concrete apron under the tractor's wheels. Narrow ribs cross the gradient.
  const apron = (x, t) => [x, -0.58 * t + 0.003, 10.74 + 2.18 * t]
  B.box(0, -0.087, 10.618, 4.98, 0.172, 0.274, 0x989280, 64)
  B.quad(apron(-2.51, 0), apron(-2.51, 1.04), apron(2.51, 1.04), apron(2.51, 0), 0x9a9384, 64)
  for (const k of [-2.51, 2.51]) {
    B.quad(apron(k, 0), [k, -0.61, 10.74], [k, -0.61, 12.98], apron(k, 1.04), 0x837d70, 64)
  }
  for (let t = 0.09; t < 0.977; t += 0.096) B.beam(apron(-2.51, t), apron(2.51, t), 0.022, 0x777468, 64)
  for (let i = 0; i < 2; i++) {
    let x = a + 12,
      z = b + 1 - i * 8,
      H = 16 - i * 3
    B.origin(x, ground(x, z) - 1, z)
    B.tube(0, 0, 0, 3, H, 0xb4bbc0, 4, 24)
    B.block(0, H / 2, 0, 5.5, H, 5.5)
    B.tube(0, H, 0, 3.22, 2.31, 0x888d8f, 0, 24, 0.53)
    B.tube(0, H + 2.25, 0, 0.6, 0.6, 0x505b62)
    for (let y = 2; y < H; y += 2) B.tube(0, y, 0, 3.07, 0.126, 0x666e71, 0, 24)
    for (let k of [-1, 1]) B.box(k * 0.31, H / 2, 3.12, 0.056, H, 0.062, roof)
    for (let y = 0; y < H; y += 0.35) B.box(0, y, 3.12, 0.68, 0.046, 0.06, roof)
  }
}
function room(B, h, col, custom) {
  // Window openings carry the same terrain view as outdoors.
  const oak = 0x875937,
    dark = 0x392f29
  for (let k of [-1, 1]) {
    if (custom) openWindow(B, k, h, col, false)
    else B.box(k * 5.4, h / 2, 0, 0.2, h, 9, col, 4)
    B.block(k * 5.4, h / 2, 0, 0.2, h, 9)
    B.box(k * 5.28, 0.13, 0, 0.06, 0.23, 8.8, oak, 1)
    B.box(k * 5.28, 3.2, 0, 0.09, 0.17, 8.8, cream)
    for (let t of [-1, 1]) {
      B.block(t * 3.15, h / 2, k * 4.4, 4.7, h, 0.2)
      let c = t * 3.36
      B.box(c, 0.445, k * 4.4, 1.76, 0.89, 0.2, col, 4)
      B.box(c, 2.98, k * 4.4, 1.76, 1.01, 0.2, col, 4)
      B.box(t * 1.64, h * 0.5, k * 4.4, 1.68, h, 0.2, col, 4)
      B.box(t * 4.87, h * 0.5, k * 4.4, 1.26, h, 0.2, col, 4)
      B.box(c, 1.69, k * 4.4, 0.062, 1.7, 0.15, cream)
      B.box(c, 1.69, k * 4.4, 1.79, 0.067, 0.15, cream)
      B.box(c, 0.89, k * 4.38, 2.04, 0.11, 0.37, cream)
      B.box(c, 2.52, k * 4.4, 1.96, 0.13, 0.28, cream)
      for (let s of [-1, 1]) B.box(c + 0.88 * s, 1.69, k * 4.4, 0.12, 1.66, 0.26, cream)
      if (custom) valance(B, c, k)
    }
  }
  B.box(0, h / 2, -4.4, 1.6, h, 0.2, col, 4)
  B.block(0, h / 2, -4.4, 1.6, h, 0.2)
  B.box(0, 3, 4.4, 1.6, 1, 0.21, col, 4)
  B.box(0, 3.4, 0, 11, 0.16, 9, 0xe1dcd2)
  B.box(0, 2.5, 4.4, 1.85, 0.12, 0.31, cream)
  for (let k of [-1, 1]) B.box(0.8 * k, 1.26, 4.4, 0.12, 2.53, 0.31, cream)
  B.box(-0.84, 1.27, 3.58, 0.09, 2.43, 1.52, 0x425753, custom ? 50 : 4)
  B.box(-0.77, 1.05, 2.99, 0.13, 0.09, 0.085, 0xca963d)
  B.box(-3.54, 0.43, -3.87, 3.36, 0.89, 0.73, oak, 53)
  B.box(-3.54, 0.93, -3.87, 3.39, 0.115, 0.78, cream)
  if (!custom) {
    B.box(2.75, 0.45, -0.11, 2.4, 0.1, 1.2, oak, 52)
    for (let t of [-1, 1])
      for (let k of [-1, 1]) B.box(2.75 + t, 0.24, -0.11 + k * 0.5, 0.1, 0.46, 0.1, dark)
    B.box(3, 0.33, 2, 3.71, 0.52, 1.25, 0x5f7060, 54)
    B.box(3, 0.78, 2.52, 3.71, 0.89, 0.28, 0x5f7060, 54)
  }
  if (!custom)
    for (let i = 0; i < 3; i++) {
      B.box(1.92 + i * 1.08, 0.63, 1.91, 1.04, 0.15, 0.92, 0x86947e)
      B.box(1.92 + i * 1.08, 0.954, 2.31, 1.04, 0.47, 0.19, 0x7a8d72)
    }
  if (!custom) {
    for (let k of [-1, 1]) B.box(3 + 1.71 * k, 0.61, 1.97, 0.29, 0.75, 1.27, 0x64755e, 54)
    B.box(0, 1.85, -4.27, 1.41, 1.32, 0.12, oak)
    B.box(0, 1.85, -4.17, 1.23, 1.1, 0.05, 0x68888f, 11)
  }
  B.tube(0, 2.74, 0, 0.28, 0.37, cream, 7, 18, 0.18)
  B.tube(0, 3.11, 0, 0.021, 0.28, dark)
  if (!custom) return
  estateRoom(B)
  readingRoom(B)
  housewares(B)
  B.box(-2.27, 0.071, 0.17, 3.72, 0.012, 2.9, 0x677477, 56)
  B.box(-2.27, 0.82, 0.17, 1.39, 0.12, 2.05, 0x764837, 52)
  for (let s of [-1, 1])
    for (let k of [-1, 1]) {
      B.box(-2.27 + s * 0.58, 0.42, 0.17 + k * 0.9, 0.086, 0.81, 0.086, dark, 1)
      B.box(-2.27 + s * 0.97, 0.51, 0.17 + k * 0.56, 0.55, 0.1, 0.51, oak, 1)
      const cx = -2.27 + s * 1.21,
        cz = 0.17 + k * 0.56
      B.box(cx - s * 0.23, 0.575, cz, 0.474, 0.057, 0.481, 0x4c695c, 54)
      B.box(cx, 0.733, cz, 0.052, 0.074, 0.447, wood, 53)
      B.box(cx + s * 0.043, 1.286, cz, 0.061, 0.116, 0.492, 0x73462d, 53)
      for (let u = -2; u <= 2; u++) {
        B.beam(
          [cx, 0.526, cz + u * 0.103],
          [cx + s * 0.047, 1.287, cz + u * 0.103],
          Math.abs(u) === 2 ? 0.043 : 0.027,
          0x754d2e,
          53,
        )
        B.tube(cx + s * 0.022, 0.924, cz + u * 0.103, 0.025, 0.127, 0x986841, 0, 7, 0.019)
      }
      for (let t of [-1, 1]) B.box(cx - s * 0.229, 0.287, cz + 0.211 * t, 0.426, 0.043, 0.042, 0x6c482f, 53)
      for (let a of [-1, 1])
        for (let b of [-1, 1])
          B.box(-2.27 + s * 0.97 + a * 0.2, 0.27, 0.17 + k * 0.56 + b * 0.2, 0.046, 0.49, 0.046, dark)
      china(B, -2.27 + s * 0.416, 0.885, 0.17 + k * 0.557, s)
    }
  for (let k = 0; k < 6; k++) {
    B.box(-4.92 + k * 0.55, 0.49, -3.48, 0.52, 0.71, 0.052, 0x936745, 53)
    B.box(-4.92 + k * 0.55, 0.75, -3.44, 0.21, 0.027, 0.035, dark)
  }
}

function house(B, a, b, rnd, detail, open = false, plot = null) {
  let y = ground(a, b) + 0.45,
    h = rnd() < 0.46 ? 3.45 : 6.7
  const palette = plot && housePaint(plot)
  if (plot) h = palette.tall ? 6.7 : 3.45
  const atFarm = !plot && open && Math.abs(b - homeZ) < 210 && Math.abs(a) < 120
  if (open) h = 3.45
  if (!detail) open = false
  B.origin(a, y, b, plot ? -plot.side * Math.PI * 0.5 : 0)
  let col = palette
    ? palette.wall
    : [0xe1ddd1, 0xc4c5af, 0xb6c4c8, 0xd2bc98, 0xd2d3d3][Math.floor(rnd() * 5)]
  B.box(0, -1.3, 0, 11, 2.6, 9, 0x7e7d77, 61)
  B.block(0, -1.3, 0, 11, 2.6, 9)
  if (open) {
    B.shelter(11, h, 9)
    B.box(0, 0.03, 0, 10.92, 0.06, 8.95, 0xb98b62, 1)
    room(B, h, col, atFarm)
    if (atFarm) porch(B, h)
  } else {
    B.box(0, h * 0.5, 0, 11, h, 9, col, 4)
    B.block(0, h * 0.5, 0, 11, h, 9)
  }
  gable(B, 11, h, 9, palette?.peak ?? 2.83, col, false, palette?.roof ?? roof)
  if (plot && detail) for (const end of [-1, 1]) B.box(0, h - 0.04, end * 4.56, 11.16, 0.26, 0.22, cream)
  if (plot) additions(B, plot, detail, h)
  B.box(-4.82, h + 1.39, 0, 0.82, 3.45, 1.13, 0x825646, 60)
  if (open) {
    B.box(-4.82, 1.72, 0, 0.82, 3.48, 1.13, 0x825646, 60)
    B.box(-4.77, 0.69, 0, 0.98, 1.39, 1.84, 0x736556, 60)
    B.box(-4.26, 0.61, 0, 0.06, 0.91, 1.28, 0x211f1c)
    B.box(-4.56, 1.39, 0, 1.52, 0.15, 2.21, wood, 1)
    B.box(-4.42, 0.14, 0, 1.72, 0.23, 2.17, 0x737575)
    B.box(-4.11, 0.31, 0, 0.26, 0.14, 0.94, 0x5c3b2b, 1)
    B.box(-4.18, 0.42, 0, 0.21, 0.11, 0.68, 0x442b25, 1)
  }
  if (!detail) {
    B.box(0, 1.26, 4.53, 1.3, 2.51, 0.1, 0x405460)
    for (let side of [-1, 1]) B.box(side * 3.36, 1.61, 4.54, 1.76, 1.68, 0.13, glass, 5)
    return
  }
  for (let t of [-1, 1]) {
    for (let k of [-1, 1]) {
      B.box(5.5 * t, h * 0.5, k * 4.5, 0.21, h, 0.19, cream)
      for (let l = 1.71; l < h; l += 3.33) {
        if (!open) {
          B.box(3.36 * t, l, k * 4.57, 1.75, 1.84, 0.09, cream)
          B.box(3.36 * t, l, k * 4.63, 1.49, 1.57, 0.06, glass, 5)
          B.box(3.36 * t, l, k * 4.69, 0.066, 1.6, 0.051, cream)
          B.box(3.36 * t, l, k * 4.69, 1.56, 0.08, 0.051, cream)
        }
        if (!open || !atFarm) B.box(t * 5.53, l, k * 2.25, 0.11, 1.73, 1.48, glass, 5)
      }
    }
    B.box(t * 4.46, 1.41, 6.43, 0.19, 2.88, 0.19, cream)
  }
  if (!open) B.box(0, 1.14, 4.57, 1.3, 2.28, 0.12, 0x405460)
  B.box(0, 2.97, 5.68, 9.8, 0.18, 2.65, palette?.roof ?? roof, 2)
  B.box(0, -0.19, 5.55, 9.5, 0.38, 2.25, wood, 50)
  B.block(0, -0.19, 5.55, 9.5, 0.38, 2.25)
  for (let j = 0; j < 6; j++) B.box(0, -0.16 * j - 0.09, 6.92 + j * 0.37, 2.6, 0.19, 0.41, wood, 1)
}

function aurora(B, x, z) {
  let cream = 0xe6e4d4,
    steel = 0x54677a
  let a = x + 469,
    b = z - 91
  B.origin(a, ground(a, b), b)
  for (let i = 0; i < 8; i++) {
    let t = (i * Math.PI) / 4,
      u = Math.sin(t),
      v = Math.cos(t)
    B.beam([41 * u, -10, 41 * v], [8 * u, 158, 8 * v], 5.2, cream)
    B.beam([8 * u, 158, 8 * v], [20 * u, 279, 20 * v], 3.1, cream)
  }
  B.tube(0, -9, 0, 14, 311, steel, 9, 28, 11)
  B.block(0, 159, 0, 26, 318, 26)
  B.overview.mass(a, B.y - 9, b, 27, 267, 27, steel)
  B.overview.mass(a, B.y + 258, b, 65, 67, 65, 0x546f7a, cream, 2)
  B.overview.mass(a, B.y + 325, b, 32, 20, 32, cream)
  B.overview.mass(a, B.y + 345, b, 5, 94, 5, steel, cream, 3)
  for (let i = 0; i < 5; i++) {
    B.tube(0, 258 + i * 13, 0, 33 - i * 2.3, 12, 0x546f7a, 5, 36, 31 - i * 2.3)
    B.tube(0, 256 + i * 13, 0, 37 - i * 2.3, 3.7, cream, 0, 36)
    B.tube(0, 259 + i * 13, 0, 36 - i * 2.3, 0.81, i ? 0x94f4ff : 0x78766d, i ? 7 : 15, 36)
  }
  B.tube(0, 322, 0, 26, 23, cream, 0, 36, 5)
  B.tube(0, 344, 0, 4, 91, steel, 0, 14, 0.61)
  B.tube(0, 435, 0, 0.88, 4, 0xff4e3d, 7)
  // Split terminal roof and ribs on the waterfront.
  for (let k of [-1, 1]) {
    B.origin(x + 654, ground(x + 654, z + k * 112), z + k * 112)
    B.box(0, 9, 0, 113, 25, 127, 0x68818a, 6)
    B.block(0, 9, 0, 113, 25, 127)
    B.overview.mass(B.x, B.y - 3.5, B.z, 113, 35, 127, 0x68818a, cream)
    for (let j = -4; j <= 4; j++) {
      B.beam([-69, 21, j * 14], [-6, 28, j * 14], 11, cream)
      B.beam([-6, 28, j * 14], [77, 62 - Math.abs(j) * 6, j * 14], 11, cream)
    }
  }
}
function solstice(B, x, z) {
  let stone = 0xe2e1db,
    copper = 0xb97248
  for (let k of [-1, 1]) {
    B.origin(x + k * 92, ground(x + k * 92, z + 426), z + 426)
    for (let j = 0; j < 9; j++) {
      let w = 53 - j * 2
      B.overview.mass(B.x + k * j * 2, B.y + j * 32 - 5, B.z, w, 34, w, 0x66818c, copper, 2, j)
      B.box(k * j * 2, j * 32 + 12, 0, w, 34, w, 0x66818c, 6)
      B.box(k * j * 2, j * 32 + 28, 0, w + 2, 2, w + 2, copper)
      for (let a of [-1, 1]) {
        B.beam(
          [k * j * 2, 32 * j - 5, a * w * 0.5],
          [k * j * 2 - 17 * k, 32 * j + 29, a * w * 0.5],
          2,
          stone,
        )
        B.box(k * j * 2 - 14 * k, 32 * j + 13, a * w * 0.5, 2.5, 34, 2, stone)
      }
    }
    B.block(0, 144, 0, 51, 296, 51)
    B.overview.mass(B.x + k * 16, B.y + 285, B.z, 28, 22, 28, copper)
    B.tube(k * 16, 285, 0, 16, 22, copper, 9, 12, 12)
  }
  B.origin(x, ground(x, z + 426), z + 426)
  for (let h of [106, 231]) {
    B.box(0, h, 0, 206, 12, 14, 0x6a8287, 6)
    B.overview.mass(B.x, B.y + h - 6, B.z, 206, 13, 14, 0x6a8287, stone)
    if (h === 106) {
      for (let j = -10; j <= 10; j++) B.box(j * 10, h + 5.91, 0, 10, 1.82, 16, stone)
    } else B.box(0, h + 6, 0, 206, 2, 16, stone)
    B.box(0, h - 6, 0, 206, 0.81, 16, 0xffae57, 7)
  }
}
export function settlement(i, j, level, layout = atlas) {
  const blocks = new Map(),
    yards = []
  let B = new District(level === 2),
    r = townSeed(i, j),
    x = i * X,
    z = j * Z
  B.overview = blockBook()
  if (i === -12 && j === -25 && level === 2) yards.push(...furniture())
  if (mod(i, 64) === 4 && j === -13) glasswater(B, x + shift(z), z)
  if (mod(i, 64) === 49 && j === 19) {
    aurora(B, x + shift(z), z)
    if (level === 2) install(B, 0)
  }
  if (mod(i, 64) === 26 && j === 3) {
    solstice(B, x + shift(z), z)
    if (level === 2) install(B, 1)
  }
  if (mod(i, 64) === 40 && j === 6) radioBase(B, level)
  if (mod(i, 64) == 0 && j === -16) {
    const barnSite = new Batch(level === 2)
    barn(barnSite, x + 40, homeZ - 76, level === 2)
    if (level !== 2) yards.push([barnSite.build(), null, 'barn'])
    if (level === 2) {
      const drive = new Batch(level === 2),
        shed = new Batch(level === 2)
      const mill = new Batch(level === 2)
      pumpHouse(mill)
      pegs(mill)
      const garden = new Batch(level === 2)
      kitchenGarden(garden)
      yards.push([garden.build(), null, 'garden'])
      yards.push([mill.build(), null, 'pump'])
      gate(drive)
      equipment(shed)
      for (let [x, z, w, d, h] of [
        [-5.96, 6.35, 1.34, 1.43, 1.01],
        [-5.47, 4.42, 1.17, 1.42, 1.01],
        [-4.87, -4.41, 2.31, 2.21, 1.11],
        [4.31, 7.67, 2.19, 1.08, 0.762],
        [-4.54, 8.76, 2.04, 0.94, 0.763],
      ])
        shed.block(x, h * 0.5, z, w, h, d)
      layout('barn', [x + 40, ground(x + 40, homeZ - 76) + 0.58, homeZ - 76], [barnSite, shed])
      yards.push([barnSite.build(), null, 'barn'])
      yards.push([drive.build(), null, 'gate'], [shed.build(), null, 'tools'])
    }
    for (let [u, v] of [
      [32, -37],
      [-84, -150],
    ]) {
      const homestead = new Batch(level === 2),
        shell = new Batch(level === 2)
      const color = r(),
        style = r()
      let seed = 0
      let pick = () => (seed++ % 2 ? style : color)
      house(homestead, x + u, homeZ + v, pick, level === 2, true)
      if (level === 2) house(shell, x + u, homeZ + v, pick, false, true)
      if (level === 2 && Math.abs(x) < 1)
        layout('farm', [x + u, ground(x + u, homeZ + v) + 0.45, homeZ + v], [homestead])
      yards.push([homestead.build(), shell.build(), 'farm'])
    }
  }
  if (urban(i, j)) {
    redbricks(B, greens(i, j), level)
    if (level === 2) {
      const bar = new Batch(true)
      promenade(B, i, j, bar)
      if (i === -15 && j === 19) {
        const shelter = new Batch(level === 2),
          cases = new Batch(level === 2)
        pavilion(shelter, cases, display)
        yards.push([shelter.build(), null, 'stalls'], [cases.build(), null, 'counters'])
      }
      const publicLots = new Map()
      for (const lot of greens(i, j)) {
        if (lot.build) continue
        const tile = [Math.floor(lot.u / 3), Math.floor(lot.v / 3)].join()
        if (!publicLots.has(tile)) publicLots.set(tile, new Batch(level === 2))
        commons(publicLots.get(tile), lot)
      }
      for (const park of publicLots.values()) yards.push([park.build(), null, 'greens'])
      const boulevard = new Batch(level === 2)
      avenue(boulevard, i, j)
      yards.push([boulevard.build(), null, 'sidewalk'])
      for (let cafe of cafes) {
        if (Math.abs(cafe.x - x) > X * 0.5 || Math.abs(cafe.z - z) > Z * 0.5) continue
        let room = new Batch(level === 2)
        crockery(room, cafe)
        layout('cafe', [cafe.x, cafe.floor, cafe.z], [bar, room])
        yards.push([room.build(), null, 'cafe'])
      }
      if (bar.i.length) yards.push([bar.build(), null, 'coffeeHouse'])
    }
    const facades = new Map()
    const fields = blocksOf(i, j, r)
    const landmarks = crests(fields, i, j)
    for (const lot of fields) {
      let extra
      if (level === 2 && lot.h > 10.61) {
        const tile = [Math.floor(lot.u / 2), Math.floor(lot.v / 2)].join()
        if (!facades.has(tile)) facades.set(tile, new Batch(level === 2))
        extra = facades.get(tile)
      }
      const planned = landmarks.get(lot)
      highrise(B, extra, lot, i, j, level, planned)
      if (planned) {
        B.overview.landmark(planned)
        capital(B, planned, level)
      }
    }
    for (const d of concourses(i, j).values())
      if (d.link && d.side === -1) {
        gardenWalk(B, d.link, level)
        if (level === 2) {
          const rail = new Batch(true)
          gardenRail(rail, d.link)
          yards.push([rail.build(), null, 'skywalk'])
        }
      }
    townBuildings(B, i, j, level)
    for (const row of facades.values()) yards.push([row.build(), null, 'frontage'])
  }
  const outskirts = subdivision(i, j)
  if (outskirts) for (const lot of outskirts.plots) building(B, lot, level)
  const millTown = hamlet(i, j)
  if (millTown) {
    const ink = level === 2 ? new Batch() : null
    for (let b of millPlots(millTown).plots) {
      if (b.kind !== 'granary') building(B, b, level)
      else raiseMill(B, b, level, yards, ink)
    }
    if (ink) {
      nameBoards(B, millTown, ink)
      yards.push([ink.build(), null, 'millInk'])
    }
  }
  if (i === village[0] && j === village[1]) {
    const field = new Batch(level === 2)
    stands(field, level === 2)
    yards.push([field.build(), null, 'ballpark'])
  }
  if (level) paddock(B, i, j)
  if (level) {
    for (let k = -16; k <= 16; k++)
      for (let t of [-1, 1]) {
        const plot = address(i, j, k, t)
        if (!plot) continue
        const shape = (B, detail) => cottage(B, plot, detail, gable)
        if (level === 2) {
          const id = Math.floor(k / 3)
          if (!blocks.has(id)) blocks.set(id, [new Batch(level === 2), new Batch(level === 2)])
          const [near, far] = blocks.get(id)
          shape(near, true)
          shape(far, false)
        } else shape(B, false)
      }
  }
  const shell = B.build()
  B.overview.finish(shell)
  const lots = [[shell, null], ...yards]
  const glazing = B.bays.finish(shell)
  if (glazing) lots.push([glazing, null, 'elevations'])
  for (let [close, shell] of blocks.values()) lots.push([buildRow(close), shell.build()])
  return lots
}
