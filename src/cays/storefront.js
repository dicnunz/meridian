import { chalk, stone, sand, pale, slate, oiled, iron, gilt, cream, blue } from './joiner.js'
const { PI, cos, sin } = Math
const white = 0xffffff
function signboard(f, x, y, z, w, h) {
  f.sill(x, y - h * 0.533, z, w * 1.048, h * 1.07, 0.216, 0x563624, 2)
  f.wall(x, y - h * 0.5, z + 0.114, w, h, white, -16, 1, 1)
  if (!f.detail) return
  for (const k of [-1, 1]) {
    f.sill(x, y + k * h * 0.5 - 0.032, z + 0.083, w * 1.061, 0.062, 0.169, gilt, 1)
    f.sill(x + k * w * 0.5, y - h * 0.5, z + 0.138, 0.057, h, 0.066, gilt, 1)
    f.beam(
      [x + k * w * 0.394, y + h * 0.65, z - 0.17],
      [x + k * w * 0.394, y + h * 0.755, z + 0.392],
      0.029,
      iron,
      7,
    )
    f.box(x + k * w * 0.394, y + h * 0.716, z + 0.366, 0.476, 0.081, 0.148, iron, 7)
    f.patch(x + k * w * 0.394, y + h * 0.666, z + 0.362, 0.389, 0.079, cream, 3)
  }
}
function shade(f, x, y, z, w, d, drop) {
  const n = f.near ? 16 : f.detail ? 9 : 3
  for (let j = 0; j < n; j++) {
    const a = j / n,
      b = (j + 1) / n
    const q = (t, k) => [x + k * w * 0.5, y - drop * t * (0.68 + 0.32 * t), z + t * d]
    f.quad(q(a, -1), q(a, 1), q(b, 1), q(b, -1), white, -12, w, d / n)
  }
  const end = z + d
  f.wall(x, y - drop - 0.234, end, w, 0.239, white, -12, w, 0.236)
  if (f.detail) {
    for (let s of [-1, 1]) {
      const u = x + w * s * 0.483
      f.beam([u, y - 0.07, z], [u, y - drop, end], 0.047, iron, 7)
      f.beam([u, y - 0.862, z], [u, y - drop - 0.036, end], 0.036, iron, 7)
      f.box(u, y - 0.864, z, 0.124, 0.163, 0.161, iron, 7)
    }
    f.box(x, y - drop - 0.019, end - 0.036, w, 0.062, 0.061, stone, 1)
    if (f.near) {
      const v = y - drop - 0.217
      const n = Math.round(w / 0.323)
      for (let j = 0; j < n; j++) {
        const span = w / n,
          u = x + w * ((j + 0.5) / n - 0.5)
        f.quad(
          [u - span * 0.49, v, end],
          [u + span * 0.49, v, end],
          [u + span * 0.321, v - 0.087, end + 0.014],
          [u - span * 0.321, v - 0.087, end + 0.014],
          white,
          -12,
          span,
          0.079,
        )
      }
      f.box(x, y + 0.008, z, w + 0.071, 0.107, 0.138, 0x473729, 1)
    }
  }
}
function door(f, width, h, industrial) {
  f.sill(0, 0.0, 0.02, width + 0.247, h + 0.183, 0.141, 0x594230, 2)
  f.wall(0, 0.03, 0.109, width, h, white, -7)
  f.wall(0, 0.81, 0.132, width - 0.306, h - 1.123, glass, 10)
  if (f.detail) {
    f.box(0, h * 0.5, 0.163, 0.085, h, 0.099, white, -7)
    for (const s of [-1, 1]) {
      const x = s * width * 0.5
      f.sill(x, 0, 0.08, 0.139, h + 0.121, 0.289, pale, 17)
      f.sill(x, 0.0, 0.109, 0.215, 0.372, 0.31, stone, 17)
      f.sill(x, h, 0.146, 0.245, 0.22, 0.269, stone, 17)
      f.sill(x * 0.5, 0.241, 0.142, width * 0.284, 0.368, 0.041, 0x44352b, 2)
      f.sill(x * 0.5, 0.283, 0.164, width * 0.249, 0.285, 0.041, white, -7)
      f.sill(x * 0.5, 1.96, 0.162, width * 0.421, 0.051, 0.069, white, -7)
      f.sill(x * 0.5, 0.108, 0.163, width * 0.421, 0.124, 0.067, gilt, 1)
      if (f.near) {
        f.tube(x * 0.18, 0.849, 0.237, 0.021, 0.513, gilt, 1, 9)
        for (const y of [0.879, 1.328]) f.box(x * 0.18, y, 0.18, 0.037, 0.041, 0.119, gilt, 1)
        for (let i = -1; i <= 1; i += 2)
          f.box(x * 0.5 + i * width * 0.083, h * 0.551, 0.167, 0.029, h * 0.443, 0.042, white, -7)
      }
    }
    f.sill(0, 0.0, 0.173, width + 0.349, 0.097, 0.381, sand, 17)
    if (industrial) f.box(0, 2.84, 0.145, width, 0.316, 0.082, slate, 1)
  }
}
const glass = 0x295160
function blade(f, x, y) {
  const old = f.pivot(x, y, 1.021, -PI * 0.5)
  f.box(0, 0, 0, 1.473, 0.718, 0.113, iron, 7)
  for (const s of [-1, 1]) {
    const p = f.pivot(0, 0, s * 0.059, s > 0 ? 0 : PI)
    f.wall(0, -0.236, 0, 1.327, 0.462, white, -16, 1, 1)
    f.origin(...p)
    f.box(s * 0.526, 0.497, 0, 0.046, 0.337, 0.036, iron, 7)
    f.box(0, s * 0.281, 0, 1.446, 0.025, 0.144, gilt, 1)
  }
  f.origin(...old)
  f.box(x, y + 0.643, 0.927, 0.086, 0.074, 1.925, iron, 7)
  f.beam([x, y + 0.955, 0.0], [x, y + 0.677, 1.178], 0.041, iron, 7)
}
// Side and rear walls have service doors, mail slots and loading lights.
// A shop's signs share an address even if its neighbours load first.
export function store(f, m, side, bays, w) {
  const k = m.form,
    front = !side,
    back = side === 2,
    plant = k === 6 || k === 10
  const h = m.plinth,
    b = w * 0.5
  const down = side ? (back ? 3 : 2) : 0
  const roll = front ? 40 + (k % 8) : plant ? 43 : 41 + (side % 2) * 2
  const mortar = plant ? 0x73412c : 0xccae85
  f.wall(0, 0, 0, w, h, side === 0 ? white : mortar, front ? -roll : roll, bays, 1)
  if (!f.mid) return
  const shop = front && !plant
  f.sill(0, h - 0.167, 0.045, w + 0.044, 0.217, 0.314, plant ? 0x67412c : pale, 17)
  f.sill(0, 0, 0.074, w, 0.451, 0.157, 0x6a5346, 17)
  if (front) {
    if (k === 4 || k === 2) signboard(f, 0, h - 0.796, 0.137, 4.253, 0.913)
    else if (k === 6 || k === 10) signboard(f, 0, h - 1.013, 0.166, w * 0.64, 1.466)
    else signboard(f, 0, h - 0.594, 0.149, 3.288, 0.744)
    if (shop) {
      if (k === 1 || k === 5) shade(f, 0, h - 1.071, 0.113, w - 0.481, 1.947, 0.541)
      else
        for (const s of [-1, 1])
          shade(f, s * w * 0.293, h - 1.126, 0.141, w * 0.366, k === 4 ? 2.144 : 1.633, 0.451)
    }
  }
  if (front || back) door(f, plant ? 3.131 : 1.971, plant ? 3.477 : 2.87, plant)
  if (!f.detail) return
  const heads = front && roll % 2 === 0
  const rhythm = w / bays
  for (let j = 0; j <= bays; j++) {
    const x = (j / bays - 0.5) * w
    if ((front || back) && Math.abs(x) < 1.251) continue
    f.sill(x, 0.093, 0.063, j === 0 || j === bays ? 0.209 : 0.317, h - 0.188, 0.326, mortar, 17)
    f.sill(x, 0.039, 0.106, 0.411, 0.392, 0.407, stone, 17)
    f.sill(x, h - 0.441, 0.111, 0.422, 0.157, 0.398, pale, 17)
    if (j === bays) continue
    const u = x + rhythm * 0.5
    if ((front || back) && Math.abs(u) < 1.233) continue
    f.sill(u, 0.293, 0.199, rhythm * 0.872, 0.153, 0.318, stone, 17)
    if (heads) f.arc(u, h * 0.647, 0.005, rhythm * 0.408, 0.932, 0.137, 0.178, pale, 17, 12)
    if (f.near) {
      f.sill(u, 0.413, 0.108, rhythm * 0.777, 0.073, 0.061, oiled, 2)
      for (const s of [-1, 1]) f.sill(u + s * rhythm * 0.401, 0.461, 0.083, 0.057, 2.249, 0.084, oiled, 2)
    }
  }
  if (front && shop) {
    for (const s of [-1, 1]) {
      const x = s * 1.394
      f.sill(x, 1.13, 0.235, 0.271, 0.348, 0.059, gilt, 1)
      f.box(x, 2.217, 0.393, 0.231, 0.533, 0.217, cream, 3)
      for (const y of [1.966, 2.487]) f.box(x, y, 0.356, 0.311, 0.053, 0.344, iron, 1)
      f.light(x, 2.197, 0.407, 1.69)
    }
    if (k === 3 || k === 0 || k === 7) blade(f, -b + 0.541, 3.13)
  } else if (f.near) {
    const x = b - 0.808
    f.box(x, 1.345, 0.13, 0.641, 0.857, 0.178, 0x59605a, 7)
    f.box(x, 1.354, 0.241, 0.548, 0.657, 0.088, 0x74786c, 7)
    f.box(x, 1.526, 0.288, 0.396, 0.179, 0.031, 0x222622, 7)
    for (let i = -1; i <= 1; i++) {
      f.box(x + i * 0.107, 0.62, 0.11, 0.051, 1.217, 0.061, iron, 1)
      f.box(x + i * 0.107, 1.503, 0.307, 0.064, 0.061, 0.013, i === 1 ? 0xb73624 : cream, 3)
    }
  }
}
