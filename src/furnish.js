import { Batch } from './batch.js'
import { rng } from './land.js'
import { rise, stepHeight, step, startStair, endStair, insideRail, treads, sofa } from './residence.js'

const iron = 0x344047,
  ivory = 0xeee7d7,
  linen = 0xe0dcce,
  dark = 0x24272b,
  copper = 0xb97e4d,
  steel = 0x99a5a2
const timber = [0x78513a, 0xa16a48, 0x825738, 0xad8056, 0x93674a, 0x6e4630, 0x715049, 0x966843]
const cloth = [
  0x66807d, 0x975942, 0x596779, 0xaa9c6a, 0x7b684e, 0x69785f, 0x774a41, 0xc19863, 0x61758b, 0x385e67,
  0x4f6870, 0x8d8871,
]
const backs = [0xd6c9ac, 0xcab597, 0x8e9e96, 0xc8b3a2, 0xa0afab, 0x8da4a7]
const library = [0x806759, 0x627974, 0xb8835b, 0xbead7e, 0xabcec3, 0x3d535b, 0x643833, 0xe1d4bc]
function studio(home) {
  const B = new Batch(true),
    s = home.hand,
    r = rng(home.seed)
  B.origin(home.x, home.floor, home.z, -home.side * Math.PI * 0.5)
  let base = 0
  const fabric = cloth[home.colour],
    accent = cloth[(home.colour + 5) % 12]
  const wood = timber[Math.floor(r() * timber.length)]
  const wall = backs[home.style % 6]
  const box = (u, y, v, w, h, d, c, m = 0) => B.box(u * s, y + base, v, w, h, d, c, m)
  const block = (u, y, v, w, h, d) => B.block(u * s, y + base, v, w, h, d)
  const placed = (B.fittings = [])
  function fit(id, u, y, v, w, h, d, yaw = 0, c = 0xffffff) {
    placed.push({ id, u, y: base + y, v, w, h, d, yaw, c })
  }
  const quarter = Math.PI * 0.5
  const paint = [0xfff1dd, 0xffd7bb, 0xdfeefa, 0xefddb8, 0xb9dbcd, 0xe4e8dc][home.colour % 6]
  function solid(u, y, v, w, h, d, c, m = 0) {
    box(u, y, v, w, h, d, c, m)
    block(u, y, v, w, h, d)
  }
  const pot = (u, y, v, r, h, c, m = 0, n = 13, top = r) => B.tube(u * s, y + base, v, r, h, c, m, n, top)
  const beam = (u, y, v, a, b, c, w, col, m = 0) =>
    B.beam([u * s, y + base, v], [a * s, b + base, c], w, col, m)
  function rug(x, z, w, d) {
    for (let k = 0; k < 4; k++)
      box(
        x,
        0.008 + 0.003 * k,
        z,
        w - 0.147 * k,
        0.014,
        d - 0.147 * k,
        [fabric, linen, accent, fabric][k],
        k === 3 ? 56 : 54,
      )
    for (let q of [-1, 1])
      for (let j = 0; j < 21; j++)
        box(x + w * (j / 21 - 0.478), 0.013, z + q * (d * 0.5 + 0.027), 0.029, 0.009, 0.118, linen, 55)
  }
  function stool(x, z, w, h, d, colour, mat = 51) {
    box(x, h - 0.053, z, w, 0.106, d, colour, mat)
    for (let a of [-1, 1])
      for (let b of [-1, 1])
        box(
          x + a * (w * 0.5 - 0.079),
          h * 0.47,
          z + b * (d * 0.5 - 0.079),
          0.073,
          h * 0.936,
          0.073,
          wood,
          53,
        )
    block(x, h * 0.5, z, w, h, d)
  }
  function book(x, y, z, w = 0.316) {
    box(x, y + 0.026, z, w, 0.049, w * 0.731, library[Math.floor(8 * r())], 54)
    box(x, y + 0.026, z + 0.008, w - 0.019, 0.031, w * 0.731, ivory)
  }
  function plant(x, y, z, size) {
    fit(
      12,
      x,
      y,
      z,
      0.493 * size,
      0.621 * size,
      0.471 * size,
      (r() * 2 - 1) * Math.PI,
      r() > 0.28 ? 0xf6ffe9 : 0xd8e89f,
    )
  }
  function lamp(x, y, z, s) {
    pot(x, y, z, 0.191 * s, 0.039 * s, 0x4a3f34, 14)
    pot(x, y + 0.038 * s, z, 0.028 * s, 0.384 * s, copper, 14, 12, 0.019 * s)
    pot(x, y + 0.367 * s, z, 0.219 * s, 0.241 * s, ivory, 91, 19, 0.147 * s)
    pot(x, y + 0.359 * s, z, 0.221 * s, 0.011 * s, copper, 14, 19)
    pot(x, y + 0.606 * s, z, 0.152 * s, 0.012 * s, copper, 14, 19)
  }
  function art(x, y, v, w, h, k, front) {
    const z = v + front * 0.046
    box(x, y, z, w + 0.17, h + 0.17, 0.082, wood, 53)
    box(x, y, z + front * 0.047, w + 0.086, h + 0.086, 0.028, ivory)
    const edge = front * s * w * 0.5,
      depth = z + front * 0.065
    const at = (a, b) => [x * s + a * edge, y + base + b * h * 0.5, depth]
    B.quad(at(-1, -1), at(1, -1), at(1, 1), at(-1, 1), ivory, k)
  }
  function chest(x, v, w, h, d, front, c = wood) {
    solid(x, h * 0.5, v, w, h, d, c, 52)
    box(x, h + 0.031, v, w + 0.064, 0.076, d + 0.052, wood, 50)
    let n = Math.max(1, Math.round(w / 0.716))
    for (let j = 0; j < n; j++)
      for (let l = 0; l < 3; l++) {
        const u = x + ((j + 0.5 - n * 0.5) * w) / n,
          y = ((l + 0.56) * h) / 3
        box(u, y, v + front * (d / 2 + 0.033), w / n - 0.026, h / 3 - 0.056, 0.057, c, 53)
        box(u, y + 0.017, v + front * (d / 2 + 0.094), 0.186, 0.029, 0.066, 0x775944, 14)
      }
  }
  function seat(x, z, front, desk = false) {
    const face = front > 0 ? Math.PI : 0
    if (desk) fit(11, x, 0.002, z, 0.718, 0.952, 0.797, face + 0.15, paint)
    else fit(7, x, 0.003, z, 0.506, 1.024, 0.571, face + (r() - 0.5) * 0.21, paint)
    block(x, 0.544, z, desk ? 0.729 : 0.555, 1.084, desk ? 0.798 : 0.567)
  }
  function switchplate(x, z) {
    box(x, 1.283, z, 0.207, 0.282, 0.042, ivory)
    box(x, 1.286, z - 0.024 * Math.sign(z), 0.114, 0.136, 0.032, 0xc3c8bb)
    box(x, 1.302, z - 0.044 * Math.sign(z), 0.061, 0.028, 0.011, ivory, 91)
  }

  function drapes(level) {
    for (let d of [-1, 1])
      for (let q of [-1, 1]) {
        if (!d || (level && q * home.hand > 0 && d > 0)) continue
        const u = 3.36 * q,
          depth = 4.177 * d
        box(u, 2.669, depth, 2.597, 0.047, 0.047, wood, 14)
        if (home.style % 4 === 0) {
          for (let l = 0; l < 11; l++) box(u, 2.52 - 0.049 * l, depth, 1.926, 0.037, 0.058, wood, 50)
          for (let s of [-1, 1]) box(u + 0.547 * s, 2.291, depth - d * 0.037, 0.016, 0.596, 0.021, ivory)
        } else {
          for (let v of [-1, 1])
            for (let j = 0; j < 5; j++) {
              const l = home.style & 2 ? 1.96 : 2.423
              box(
                u + v * (0.757 + j * 0.129),
                2.666 - l / 2,
                depth + Math.sin(j * 2.98) * 0.082,
                0.188,
                l,
                0.041,
                home.style & 1 ? linen : accent,
                55,
              )
              pot(u + v * (0.757 + j * 0.129), 2.591, depth, 0.027, 0.089, copper, 14, 6)
            }
        }
      }
  }
  function ceiling(x, z) {
    if ((home.style + Math.round(x)) & 2) {
      fit(17, x, 2.36, z, 0.397, 0.79, 0.397)
      return
    }
    pot(x, 3.045, z, 0.077, 0.173, dark, 14)
    pot(x, 2.743, z, 0.016, 0.353, steel, 14, 8)
    pot(x, 2.603, z, 0.303, 0.146, wood, 53, 20, 0.134)
    pot(x, 2.576, z, 0.286, 0.049, ivory, 91, 20)
  }
  function shelves(side) {
    const u = 4.982 * side,
      v = -0.487
    fit(20, u, 0, v, 1.419, 2.156, 0.498, -side * quarter, paint)
    block(u, 1.078, v, 0.498, 2.156, 1.419)
    const y = [0.052, 0.19, 0.325, 0.465, 0.619, 0.806].map((y) => 2.156 * y)
    for (let k of [1, 3, 4, 5]) {
      fit(
        6,
        u - side * 0.076,
        y[k],
        v + (k % 2 ? -0.319 : 0.268),
        0.301,
        k === 4 ? 0.289 : 0.237,
        0.201,
        -side * quarter,
        [0xffffff, 0xfff1e2, 0xdfd8b8, 0xd3dff3][k % 4],
      )
      for (let j = 0; j < (k === 4 ? 2 : 6); j++) {
        const a = u - side * (0.045 + 0.03 * r()),
          z = v + (k % 2 ? 0.113 : -0.611) + j * 0.079
        const h = 0.148 + r() * 0.082
        box(a, y[k] + h * 0.5, z, 0.26, h, 0.072, library[Math.floor(8 * r())], 54)
        box(a - side * 0.131, y[k] + h * 0.722, z, 0.009, 0.021, 0.066, ivory)
      }
    }
    for (let i = 0; i < 2; i++) {
      const high = i ? 5 : 2
      const x = u - 0.066 * side
      if (i) plant(x, y[high], v + 0.322, 0.412)
      else for (let n = 0; n < 3; n++) book(u, y[high] + n * 0.049, v + 0.254, 0.273)
    }
    plant(u, 2.158, v - 0.386, 0.885)
  }
  function lounge(entry) {
    const x = entry.u,
      z = entry.v
    rug(x, z - 0.89, 3.78, 3.124)
    const id = (home.style >> 1) % 4
    const height = [1.018, 1.111, 1.196, 1.233][id]
    fit(id, x, 0.021, z, 2.917, height, 1.058, Math.PI, paint)
    if (id !== 1) {
      for (let q of [-1, 1]) {
        fit(
          4,
          x + q * (id === 3 ? 1.071 : 0.831),
          [0.554, 0.565, 0.513, 0.589][id],
          z + 0.064,
          0.529,
          0.447,
          0.348,
          Math.PI + q * 0.32,
          q < 0 ? 0xffeacc : 0xdcd1a2,
        )
      }
    }
    block(x, 0.583, z, 2.947, 1.161, 1.079)
    const table = home.style & 32 ? 9 : 10
    if (table === 9) fit(9, x, 0.023, z - 1.619, 0.872, 0.456, 1.916, quarter)
    else fit(10, x, 0.023, z - 1.619, 1.907, 0.456, 0.933, 0, paint)
    block(x, 0.235, z - 1.619, 1.932, 0.491, 0.907)
    book(x + 0.28, 0.48, z - 1.682, 0.432)
    book(x + 0.198, 0.529, z - 1.732, 0.321)
    pot(x - 0.407, 0.479, z - 1.751, 0.075, 0.152, ivory, 0, 14, 0.087)
    pot(x - 0.407, 0.629, z - 1.751, 0.079, 0.003, 0x472719)
    plant(x - 0.711, 0.48, z - 1.46, 0.615)
    shelves(Math.sign(x))
    const u = 4.989 * Math.sign(x)
    fit(19, u, 0.003, z + 0.015, 0.486, 0.624, 0.587)
    block(u, 0.31, z + 0.015, 0.505, 0.628, 0.591)
    lamp(u, 0.63, z, 0.88)
    if (home.tall) {
      chest(x, -3.961, 2.346, 0.736, 0.492, 1)
      for (let q of [-1, 1]) {
        box(x + 0.97 * q, 1.048, -3.936, 0.264, 0.466, 0.33, dark, 54)
        box(x + 0.97 * q, 1.048, -3.761, 0.215, 0.404, 0.045, 0x34363a, 55)
      }
      fit(18, x, 0.805, -3.929, 0.861, 0.65, 0.53)
      fit(6, x + 0.625, 0.806, -3.918, 0.258, 0.299, 0.214)
      plant(x - 0.636, 0.806, -3.951, 0.688)
      plant(x + 1.684, 0.011, -3.812, 1.871)
    }
  }
  function kitchen(x, side) {
    const front = 1
    const span = (u, w) => {
      chest(x + u * side, -3.865, w, 0.859, 0.728, front, wood)
      box(x + u * side, 0.964, -3.85, w + 0.051, 0.078, 0.823, linen, 61)
    }
    span(-0.657, 1.917)
    span(1.336, 0.559)
    box(x - 0.447 * side, 1.009, -3.821, 0.82, 0.024, 0.557, steel, 14)
    box(x - 0.447 * side, 1.025, -3.817, 0.69, 0.012, 0.421, 0x51605e, 14)
    pot(x - 0.516 * side, 1.01, -4.162, 0.031, 0.325, steel, 14)
    box(x - 0.516 * side, 1.319, -4.056, 0.054, 0.039, 0.246, steel, 14)
    pot(x - 0.516 * side, 1.24, -3.955, 0.032, 0.079, steel, 14)
    fit(15, x + 0.679 * side, 0.002, -3.838, 0.685, 1.058, 0.82)
    block(x + 0.679 * side, 0.516, -3.838, 0.686, 1.037, 0.83)
    pot(x + 0.694 * side, 1.07, -3.711, 0.151, 0.196, r() > 0.5 ? 0xa44435 : steel, 14, 17, 0.164)
    pot(x + 0.694 * side, 1.269, -3.711, 0.17, 0.037, steel, 14, 17, 0.139)
    pot(x + 0.694 * side, 1.308, -3.711, 0.047, 0.023, dark)
    for (let q of [-1, 1]) box(x + 0.694 * side + 0.183 * q, 1.222, -3.711, 0.071, 0.045, 0.079, dark, 14)
    for (let j = 0; j < 4; j++)
      pot(x + 1.277 * side, 1.014 + j * 0.021, -3.806, 0.139, 0.026, ivory, 0, 12, 0.169)
    plant(x - 1.26 * side, 1.013, -3.852, 0.719)
    const f = x + 2.083 * side
    solid(f, 1.121, -3.789, 0.827, 2.241, 0.83, steel, 14)
    for (const [y, h] of [
      [0.648, 1.24],
      [1.747, 0.884],
    ]) {
      box(f, y, -3.327, 0.813, h, 0.109, 0xd2d4c8, 14)
      box(f - side * 0.323, y, -3.223, 0.036, h * 0.55, 0.144, dark, 14)
    }
    for (let i = 0; i < 4; i++)
      box(f + 0.39 * r() - 0.136, 1.573 + 0.429 * r(), -3.261, 0.074, 0.083, 0.017, library[i + 2])
    box(f, 2.33, -3.928, 0.49, 0.179, 0.475, 0xbe8d59, 50)
  }

  function bedroom(side) {
    const x = 3.741 * side
    const v = -2.194
    if (home.style & 3) {
      fit(13, x, 0.007, v, 1.935, 1.793, 2.357, -side * quarter, home.style & 4 ? 0xe4f1eb : 0xfff2e6)
      block(x, 0.364, v, 2.367, 0.729, 1.953)
      for (let q of [-1, 1]) block(x + q * 1.097, 1.041, v, 0.149, 1.576, 1.959)
    } else {
      solid(x, 0.239, v, 2.247, 0.419, 1.942, wood, 52)
      box(x, 0.55, v, 2.228, 0.399, 1.941, linen, 55)
      box(x - 0.279 * side, 0.768, v, 1.718, 0.151, 1.922, fabric, 54)
      box(x + 1.124 * side, 0.711, v, 0.112, 1.383, 2.117, wood, 50)
      box(x - 0.647 * side, 0.852, v, 0.551, 0.072, 1.942, accent, 57)
      box(x - 0.787 * side, 0.526, v, 0.326, 0.555, 2.046, accent, 57)
      for (let q of [-1, 1]) {
        box(x + 0.751 * side, 0.831, v + q * 0.458, 0.431, 0.173, 0.803, ivory, 55)
        fit(
          4,
          x + 0.471 * side,
          0.812,
          v + q * 0.435,
          0.636,
          0.39,
          0.358,
          -side * quarter + 0.26 * q,
          paint,
        )
      }
    }
    for (let q of [-1, 1]) {
      const d = v + q * 1.347
      fit(16, x + 0.762 * side, 0.003, d, 0.595, 0.653, 0.489, -side * quarter)
      block(x + 0.762 * side, 0.329, d, 0.506, 0.658, 0.598)
      if (q > 0) lamp(x + 0.722 * side, 0.657, d, 0.854)
      else fit(14, x + 0.751 * side, 0.657, d, 0.177, 0.236, 0.088, -side * quarter - 0.32 * side)
    }
    rug(1.989 * side, v, 1.581, 2.831)
    art(1.723 * side, 1.824, -4.273, 0.749, 0.939, 43 + (home.style % 4), 1)
  }
  function staircase() {
    const a = insideRail,
      b = 5.27
    for (let j = 0; j < treads; j++) {
      const z = startStair - step * (j + 0.5)
      const y = (j + 1) * stepHeight
      box((a + b) * 0.5, y - 0.071, z, b - a, 0.147, step + 0.02, wood, 50)
      box((a + b) * 0.5, y - stepHeight * 0.51, z + step * 0.31, b - a, stepHeight, 0.052, linen, 58)
      box((a + b) * 0.5, y + 0.002, z + step * 0.46, b - a, 0.019, 0.046, 0x554239, 51)
      box(a, y + 0.411, z, 0.054, 0.962, 0.059, wood, 51)
    }
    const mid = (startStair + endStair) * 0.5
    const run = startStair - endStair
    // Side walls extend below the flight. Keep both landings free.
    for (let j = 0; j < treads; j++) {
      const y = stepHeight * (j + 1)
      box(a, y * 0.5, startStair - step * (j + 0.5), 0.128, y, step + 0.002, wall, 58)
    }
    beam(a, 0.097, startStair, a, rise + 0.097, endStair, 0.17, wood, 51)
    block(a, rise * 0.5, mid, 0.15, rise + 2.34, run)
    beam(a, 1.043, startStair, a, 1.043 + rise, endStair, 0.115, wood, 51)
    beam(b, 0.911, startStair, b, 0.911 + rise, endStair, 0.087, wood, 51)
    box(a, rise + 0.92, mid, 0.093, 0.113, run, wood, 52)
    for (let j = 0; j <= 17; j++)
      box(a, rise + 0.459, startStair - (j * run) / 17, 0.041, 0.922, 0.047, iron, 14)
    box((a + b) * 0.5, rise + 0.919, startStair, b - a, 0.123, 0.112, wood, 51)
    for (let j = 0; j <= 7; j++)
      box(a + (j * (b - a)) / 7, rise + 0.464, startStair, 0.051, 0.928, 0.054, iron, 14)
    block((a + b) * 0.5, rise + 0.464, startStair, b - a, 0.965, 0.117)
    box((a + b) * 0.5, 1.593, endStair + 0.038, b - a, 3.183, 0.092, wall, 58)
    block((a + b) * 0.5, 1.376, endStair + 0.038, b - a, 2.748, 0.092)
    for (let j of [0, 5, 10, 15]) {
      const z = startStair - (j + 0.56) * step
      box(b - 0.043, 0.406 + j * stepHeight, z, 0.066, 0.061, 0.147, ivory, 91)
    }
  }

  function washroom() {
    // Leave an opening on the landing side of the tiled partition.
    solid(0.191, 1.517, 3.356, 0.127, 3.061, 1.881, wall, 58)
    solid(0.191, 1.517, 0.503, 0.127, 3.061, 0.989, wall, 58)
    box(0.191, 2.773, 1.702, 0.142, 0.572, 1.423, wall, 58)
    for (let v of [1, 2.445]) box(0.191, 1.234, v, 0.169, 2.47, 0.091, wood, 53)
    solid(1.842, 1.521, 0.009, 3.372, 3.049, 0.124, wall, 58)
    box(1.793, 0.008, 2.118, 3.071, 0.021, 4.047, 0xb3c1b5, 48)
    solid(1.415, 0.413, 0.423, 1.85, 0.798, 0.631, 0x728a87, 53)
    box(1.415, 0.84, 0.423, 1.88, 0.093, 0.677, ivory, 61)
    pot(1.426, 0.884, 0.499, 0.197, 0.141, ivory, 0, 18, 0.273)
    pot(1.426, 1.026, 0.499, 0.24, 0.015, 0x789292)
    pot(1.426, 0.858, 0.174, 0.027, 0.381, steel, 14)
    box(1.426, 1.217, 0.243, 0.055, 0.051, 0.193, steel, 14)
    box(1.421, 1.838, 0.133, 1.241, 1.079, 0.103, wood, 53)
    box(1.421, 1.838, 0.198, 1.129, 0.967, 0.049, 0x89a4ad, 5)
    box(1.421, 2.422, 0.216, 0.741, 0.067, 0.062, ivory, 91)
    plant(0.846, 0.892, 0.413, 0.763)
    box(2.864, 0.268, 3.027, 1.216, 0.458, 2.117, ivory)
    box(2.864, 0.491, 3.027, 1.036, 0.021, 1.894, 0xadcac5)
    block(2.864, 0.268, 3.027, 1.221, 0.546, 2.123)
    pot(3.368, 0.58, 2.416, 0.035, 1.68, steel, 14)
    box(3.162, 2.224, 2.416, 0.442, 0.047, 0.057, steel, 14)
    pot(2.978, 2.162, 2.416, 0.124, 0.088, steel, 14, 12, 0.056)
    for (let j = 0; j < 12; j++)
      box(2.257 + 0.027 * Math.sin(j * 2.93), 1.476, 3.969 - j * 0.078, 0.054, 1.878, 0.114, linen, 55)
    box(2.253, 2.438, 3.018, 0.037, 0.042, 2.188, steel, 14)
    for (let j = 0; j < 3; j++)
      box(1.096, 0.105 + j * 0.164, 3.923, 0.764, 0.137, 0.364, j === 1 ? fabric : ivory, 55)
  }
  function desk(x, v, far) {
    const facing = far ? 1 : -1
    stool(x, v, 2.173, 0.783, 0.787, wood)
    seat(x - 0.166, v + facing * 0.839, facing, true)
    box(x, 0.837, v, 0.471, 0.052, 0.3, dark, 14)
    box(x, 1.026, v - 0.159 * facing, 0.076, 0.397, 0.061, dark, 14)
    box(x, 1.281, v - 0.156 * facing, 0.867, 0.545, 0.072, 0x27313b, 14)
    const x1 = (x - 0.393 * facing) * s,
      x2 = (x + 0.393 * facing) * s
    const z = v - 0.111 * facing
    B.quad(
      [x1, 1.051 + base, z],
      [x2, 1.051 + base, z],
      [x2, 1.512 + base, z],
      [x1, 1.512 + base, z],
      ivory,
      42 + (home.style % 5),
    )
    box(x, 0.803, v + 0.244 * facing, 0.631, 0.029, 0.212, 0x474f57, 14)
    for (let k = 0; k < 7; k++) box(x, 0.819, v + (0.161 + 0.028 * k) * facing, 0.577, 0.005, 0.018, steel)
    book(x + 0.703, 0.786, v, 0.319)
    box(x - 0.961, 0.798, v, 0.178, 0.033, 0.125, dark, 14)
    fit(5, x - 0.952, 0.778, v, 0.206, 0.895, 0.568, -quarter, paint)
  }
  function bedroomWall(side, two) {
    const x = side * 1.04
    const z = -0.469
    solid(x, 1.589, -3.22, 0.121, 3.175, 2.202, wall, 58)
    solid(x, 1.589, -0.663, 0.121, 3.175, 0.41, wall, 58)
    box(x, 2.782, -1.473, 0.13, 0.792, 1.562, wall, 58)
    for (let w of [-0.869, -2.121]) box(x, 1.194, w, 0.183, 2.388, 0.078, wood, 52)
    solid(side * 3.137, 1.573, z, 4.336, 3.175, 0.138, wall, 58)
    if (two) {
      art(side * 2.614, 1.827, z + 0.078, 1.873, 1.237, 44 + (home.style % 3), 1)
      chest(side * 2.747, 0.03, 2.181, 0.871, 0.593, 1)
      plant(side * 3.311, 0.951, 0.143, 0.967)
      lamp(side * 2.001, 0.944, 0.143, 1.026)
    } else art(side * 2.729, 1.651, z + 0.073, 1.497, 1.124, 43 + (home.style % 4), 1)
  }
  function trims(high) {
    for (let d of [-1, 1]) {
      box(d * 5.273, 0.079, 0, 0.059, 0.152, 8.636, wood, 53)
      box(d * 5.236, 2.989, 0, 0.109, 0.117, 8.63, ivory)
      box(0, 2.997, d * 4.226, 10.462, 0.122, 0.139, ivory)
      if (d < 0 || high) box(0, 0.084, 4.25 * d, 10.564, 0.164, 0.053, wood, 53)
      else for (let k of [-1, 1]) box(k * 3.164, 0.082, 4.253, 4.234, 0.16, 0.053, wood, 53)
    }
  }
  const entry = sofa(home)
  const side = entry.u < 0 ? 1 : -1
  drapes(0)
  trims(false)
  switchplate(-1.251, 4.249)
  lounge(entry)
  const back = home.tall ? 1.522 : entry.u
  kitchen(back, home.tall ? -1 : side)
  ceiling(entry.u, 0.73)
  ceiling(home.tall ? 1.576 : side * 2.24, -1.286)
  if (home.tall) {
    fit(8, 1.664, 0.007, -0.116, 1.821, 0.88, 1.111, 0, paint)
    block(1.664, 0.411, -0.116, 1.723, 0.829, 1.029)
    for (let k of [-1, 1]) {
      const x = 1.659,
        v = -0.116 + 0.276 * k
      pot(x, 0.823, v, 0.135, 0.023, ivory, 0, 28, 0.164)
      pot(x, 0.845, v, 0.12, 0.002, 0xc8bba6, 0, 24, 0.122)
      pot(x, 0.847, v, 0.112, 0.003, ivory, 0, 24)
      for (let t of [-1, 1]) {
        box(x + 0.242 * t, 0.828, v, 0.089, 0.008, 0.238, accent, 55)
        box(x + 0.242 * t, 0.839, v, 0.019, 0.018, 0.179, steel, 14)
        if (t === k) {
          box(x + 0.242 * t, 0.84, v + 0.083 * k, 0.024, 0.015, 0.093, steel, 14)
        } else {
          box(x + 0.242 * t, 0.841, v + 0.075 * k, 0.049, 0.014, 0.031, steel, 14)
          for (let a of [-1, 0, 1])
            box(x + 0.242 * t + 0.021 * a, 0.844, v + 0.109 * k, 0.009, 0.011, 0.059, steel, 14)
        }
      }
      const mx = 1.661 + 0.409 * k,
        mz = -0.114 + 0.201 * k
      pot(mx, 0.823, mz, 0.067, 0.129, 0x749191, 0, 16, 0.077)
      pot(mx, 0.95, mz, 0.063, 0.002, 0x432819, 0, 16)
      box(mx + 0.103 * k, 0.882, mz, 0.02, 0.068, 0.028, 0x749191)
      for (let u of [-1, 1]) box(mx + 0.077 * k, 0.882 + u * 0.038, mz, 0.058, 0.012, 0.027, 0x749191)
      seat(1.657, -0.112 + 0.894 * k, k)
    }
    plant(2.208, 0.82, -0.17, 0.625)
    art(-1.485, 1.867, -4.27, 0.667, 1.034, 43 + (home.style % 4), 1)
    staircase()
    base = rise
    drapes(1)
    trims(true)
    switchplate(2.539, -4.249)
    bedroom(-1)
    bedroomWall(-1, true)
    washroom()
    ceiling(-2.797, -2.081)
    ceiling(-1.953, 2.601)
    ceiling(1.573, 2.06)
    desk(-3.152, 3.76, false)
    plant(-4.743, 0.01, 1.151, 1.693)
    rug(-1.69, 2.016, 2.304, 1.957)
  } else {
    bedroom(side)
    bedroomWall(side, false)
    desk(side * 3.12, 3.671, false)
    plant(side * 4.766, 0.017, 1.16, 1.573)
    ceiling(side * 3.247, 2.114)
    chest(side * 3.247, 0.011, 2.492, 0.761, 0.421, 1)
    lamp(side * 3.992, 0.835, 0.057, 0.915)
    book(side * 2.957, 0.832, 0.062, 0.461)
    plant(side * 2.312, 0.836, 0.013, 0.81)
    rug(side * 3.034, 1.821, 2.648, 1.876)
    fit(8, entry.u, 0.002, -1.149, 1.546, 0.866, 0.894, 0, paint)
    block(entry.u, 0.411, -1.149, 1.549, 0.816, 0.851)
    plant(entry.u, 0.811, -1.143, 0.81)
    for (let k of [-1, 1]) pot(entry.u + 0.536 * k, 0.812, -1.27, 0.151, 0.021, ivory)
  }
  return B
}
export function furnish(home) {
  const b = studio(home)
  const g = b.build()
  g.userData.fittings = b.fittings
  return g
}
