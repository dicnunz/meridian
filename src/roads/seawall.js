// Utility stations are set out at survey points around the two
// collars. The end of a street has its own access shaft and pump
// controls. The engraving agrees with the sector on the wall.
import { headlands, pad, width } from './watch.js'
const { sin, cos, PI, hypot } = Math
const zinc = 0x919997,
  steel = 0x49565b,
  iron = 0x394147,
  tar = 0x22282a,
  ink = 0x1d2021,
  yellow = 0xe6a128,
  light = 0xffdda4,
  cream = 0xe6e1ca,
  stone = 0x938e82,
  seal = 0x353534
const glyph = {
  N: '00096069',
  S: '685919080615536361501001',
  0: '011050616859190801',
  1: '073930 1050',
  2: '0719596866200060',
  3: '095968664563615000 2545',
  4: '590262 5950',
  5: '690905556461501001',
  6: '5819080110506163541403',
  7: '096920',
  8: '011050616354150301 1554685919080615',
  9: '1040516859190806155565',
}
// Stroke corners meet on a mitre. The same mark is scaled for the mast and hatch.
function stationId(B, q, x, y, z, h, col = cream) {
  const s = h / 10
  for (let i = 0; i < 4; i++) {
    const symbol = glyph[q.number[i]]
    for (let path of symbol.split(' ')) {
      const line = []
      for (let j = 0; j < path.length; j += 2) {
        const p = [x + s * (+path[j] - 3 + (i - 1.5) * 10), y + s * (+path[j + 1] - 4.5), z]
        if (!j || p[0] !== line.at(-1)[0] || p[1] !== line.at(-1)[1]) line.push(p)
      }
      const norms = []
      for (let j = 1; j < line.length; j++) {
        const dx = line[j][0] - line[j - 1][0],
          dy = line[j][1] - line[j - 1][1]
        const size = hypot(dx, dy)
        norms.push([-dy / size, dx / size])
      }
      const closed = path.slice(0, 2) === path.slice(-2)
      let a, b
      for (let j = 0; j < line.length; j++) {
        const [X, Y] = line[j]
        const u = norms[j - 1] || (closed ? norms.at(-1) : norms[0])
        const v = norms[j] || (closed ? norms[0] : norms.at(-1))
        const k = (0.739 * s) / Math.max(0.35, 1 + u[0] * v[0] + u[1] * v[1])
        const dx = (u[0] + v[0]) * k,
          dy = (u[1] + v[1]) * k
        const c = [X - dx, Y - dy, z],
          d = [X + dx, Y + dy, z]
        if (j) B.quad(a, c, d, b, col, 903)
        a = c
        b = d
      }
    }
  }
}
// Rolled barrier kerb and a second inset channel. The radial joints
// and the dished lid of the access shaft remain distinct up close.
function refuge(B, q) {
  B.origin(q.x, q.y, q.z, q.facing)
  const facing = (2 * PI) / 56
  for (let j = 0; j < 56; j++) {
    const polar = (a, r, h) => [r * sin(a), h, r * cos(a)]
    const a = facing * j,
      b = a + facing
    const strip = (r, h, t, k, tint, material, shade = 1, trim = 0) => {
      B.quad(
        polar(a + trim, r, h),
        polar(b - trim, r, h),
        polar(b - trim, t, k),
        polar(a + trim, t, k),
        tint,
        material,
        r * facing,
        hypot(r - t, h - k),
        shade,
      )
    }
    const mat = j % 3 === 0 ? 0x9b988f : stone
    const ao = 0.79 + 0.196 * sin(a - 0.75)
    strip(pad, -0.236, pad, 0.072, seal, 901, 0.85)
    strip(pad, 0.072, pad - 0.043, 0.253, mat, 901, ao)
    strip(pad - 0.043, 0.253, pad - 0.093, 0.281, 0xb8b3a4, 901, 0.96)
    strip(pad - 0.093, 0.281, pad - 0.383, 0.277, mat, 901, 1.22)
    strip(pad - 0.383, 0.277, pad - 0.402, 0.263, seal, 901)
    strip(pad - 0.402, 0.263, pad - 0.402, 0.47, iron, 902, ao)
    strip(pad - 0.402, 0.47, pad - 0.477, 0.539, zinc, 902)
    strip(pad - 0.477, 0.539, pad - 0.491, 0.532, steel, 902)
    strip(pad - 0.491, 0.532, 2.223, 0.532, mat, 901, 0.98)
    strip(2.223, 0.532, 2.104, 0.539, steel, 902)
    strip(2.104, 0.539, 0, 0.539, iron, 902, 0.78)
    if (j % 2 === 0) {
      const sx = sin(a),
        cz = cos(a)
      B.quad(
        polar(a - 0.003, 4.12, 0.286),
        polar(a + 0.003, 4.12, 0.286),
        polar(a + 0.003, 3.838, 0.281),
        polar(a - 0.003, 3.838, 0.281),
        seal,
      )
      B.box(2.161 * sx, 0.558, 2.161 * cz, 0.074, 0.045, 0.074, zinc, 902)
    }
    if (j % 4 < 2) strip(3.823, 0.32, 3.823, 0.438, j % 8 < 4 ? yellow : cream, 903, 0.94, 0.004)
  }
  // A guard chain on cast pedestals protects the raised mechanism.
  const polar = (a, r, h) => [r * sin(a), h, r * cos(a)]
  for (let i = 0; i < 12; i++) {
    const a = (2 * PI * i) / 12,
      b = (2 * PI * (i + 1)) / 12
    const [x, , z] = polar(a, 3.527, 0)
    B.tube(x, 0.529, z, 0.102, 0.106, iron, 902, 10)
    B.tube(x, 0.627, z, 0.059, 0.742, steel, 902, 8)
    B.tube(x, 1.251, z, 0.063, 0.083, yellow, 903, 8)
    B.tube(x, 1.369, z, 0.07, 0.056, zinc, 902, 10, 0.042)
    if (i === 1 || i === 7) continue
    const sag = (t) => {
      const v = polar(a, 3.527, 1.21),
        w = polar(b, 3.527, 1.21)
      return [v[0] * (1 - t) + w[0] * t, 1.206 - 0.637 * t * (1 - t), v[2] * (1 - t) + w[2] * t]
    }
    for (let k = 1; k <= 5; k++) B.beam(sag((k - 1) / 5), sag(k / 5), 0.022, iron, 902)
  }
  const coat = [0x526563, 0x6f796a, 0x654e43, 0x677272, 0x677a80][q.sector % 5]
  // A spun double-arm standard. Work the supply conduit into the
  // footing. The four inspection lights have measured local emitters.
  B.tube(0, 0.533, 0, 0.611, 0.183, iron, 902, 24, 0.527)
  B.tube(0, 0.71, 0, 0.348, 0.399, steel, 902, 20, 0.306)
  B.tube(0, 0.982, 0, 0.237, 6.183, coat, 902, 20, 0.113)
  for (let [h, r] of [
    [1.07, 0.312],
    [1.38, 0.264],
    [5.39, 0.187],
    [5.68, 0.189],
    [6.68, 0.151],
    [7.1, 0.156],
  ])
    B.tube(0, h, 0, r, 0.072, steel, 902, 16)
  for (let s of [-1, 1]) {
    const r = q.arm * s
    B.beam([0.07 * s, 6.755, 0], [r, 6.948, 0], 0.121, zinc, 902)
    B.beam([0.09 * s, 5.479, 0], [2.547 * s, 6.87, 0], 0.085, steel, 902)
    B.box(r, 6.864, 0, 0.869, 0.147, 0.468, iron, 902)
    B.box(r, 6.776, 0, 0.95, 0.052, 0.541, zinc, 902)
    B.box(r, 6.728, 0, 0.831, 0.077, 0.436, light, 7)
    for (let k = -2; k <= 2; k++) B.box(r + k * 0.121, 6.951, 0, 0.034, 0.067, 0.439, steel, 902)
  }
  B.tube(0, 7.155, 0, 0.18, 0.129, iron, 902, 12, 0.114)
  B.tube(0, 7.283, 0, 0.091, 0.211, 0xfe702a, 7, 12, 0.086)
  B.tube(0, 7.494, 0, 0.102, 0.032, iron, 902, 12, 0.043)
  // Armoured switches and louvred cabinet in a factory powder coat.
  B.box(0, 0.638, 0.96, 2.131, 0.193, 0.871, seal, 901)
  B.box(0, 1.415, 0.965, 1.93, 1.409, 0.719, steel, 902)
  B.box(0, 2.136, 0.964, 2.034, 0.089, 0.828, zinc, 902)
  for (let s of [-1, 1]) {
    B.box(0.481 * s, 1.42, 1.326, 0.913, 1.352, 0.042, coat, 902)
    B.box(0.139 * s, 1.417, 1.388, 0.052, 0.248, 0.084, iron, 902)
    for (let i = 0; i < 5; i++) B.box(0.49 * s, 0.881 + i * 0.042, 1.362, 0.64, 0.026, 0.048, steel, 902)
    for (let h of [0.98, 1.815]) B.box(0.932 * s, h, 1.36, 0.057, 0.106, 0.062, zinc, 902)
    B.box(0.62 * s, 1.812, 1.357, 0.368, 0.167, 0.024, s > 0 ? cream : yellow)
    for (let k = 0; k < 3; k++) B.box(s * 0.62, 1.832 - 0.028 * k, 1.374, 0.258, 0.012, 0.009, ink)
  }
  B.box(0, 3.242, 0, 3.497, 1.266, 0.245, iron, 902)
  B.box(0, 3.238, 0.124, 3.406, 1.172, 0.043, coat, 902)
  B.box(0, 3.183, 0.15, 3.328, 1.001, 0.043, tar)
  B.box(0, 3.744, 0.145, 3.354, 0.078, 0.033, yellow, 903)
  stationId(B, q, 0, 3.184, 0.179, 0.773)
  for (let s of [-1, 1]) {
    B.beam([s * 1.524, 3.02, -0.15], [s * 0.112, 2.255, -0.105], 0.083, zinc, 902)
    B.box(s * 1.649, 3.213, -0.134, 0.06, 1.217, 0.046, zinc, 902)
  }
  // Keep right. Short fascia facing the arriving driver.
  B.box(0, 1.06, 3.612, 1.036, 1.201, 0.078, cream, 903)
  B.box(0, 1.067, 3.659, 0.967, 1.136, 0.031, ink)
  const stroke = (a, b, c, d, r) => {
    const len = hypot(c - a, d - b),
      x = ((d - b) * r) / len,
      y = ((a - c) * r) / len
    B.quad(
      [a - x, b - y, 3.684],
      [a + x, b + y, 3.684],
      [c + x, d + y, 3.684],
      [c - x, d - y, 3.684],
      cream,
      903,
    )
  }
  stroke(-0.31, 1.423, 0.23, 0.779, 0.079)
  stroke(-0.188, 0.776, 0.347, 0.776, 0.074)
  stroke(0.278, 1.202, 0.278, 0.772, 0.07)
}
function flood(B, q) {
  B.origin(q.gx, q.gy, q.gz, q.dir > 0 ? PI : 0)
  const span = width / 8
  const oxide = q.dir > 0 ? 0x994f34 : 0xae572c
  // Folded steel perimeter. Anchor plates and fastening nuts are
  // seated on a single cast plinth, clear of the road at either end.
  B.box(0, 0.028, 0, 2 * width + 0.191, 0.438, 0.312, stone, 901)
  B.box(0, 0.249, 0.014, 2 * width + 0.173, 0.049, 0.307, 0xabaaa0, 901)
  B.box(0, 1.181, 0, 2 * width + 0.138, 0.071, 0.093, zinc, 902)
  for (let h of [0.508, 0.773, 0.954]) B.box(0, h, 0, 2 * width, 0.035, 0.038, steel, 902)
  for (let i = -8; i <= 8; i++) {
    const x = i * span
    B.box(x, 0.3, 0, 0.195, 0.061, 0.238, iron, 902)
    B.box(x, 0.748, 0, 0.071, 0.862, 0.084, steel, 902)
    if (!(i % 3)) B.box(x, 1.048, 0.059, 0.109, 0.17, 0.041, yellow, 904)
    for (let s of [-1, 1]) B.box(x + s * 0.067, 0.34, 0.078, 0.034, 0.024, 0.038, zinc, 902)
  }
  // A grated intake with three successive sets of baffles and a
  // lockable access hatch. Leave the wall-side inspection walk clear.
  B.box(0, 0.048, -2.502, 13.341, 0.661, 3.257, 0x7f807d, 901)
  B.box(0, 0.404, -2.502, 13.41, 0.057, 3.298, iron, 902)
  B.box(0, 2.647, -2.842, 11.861, 4.407, 2.396, 0x30393e, 902)
  B.box(0, 4.879, -2.648, 12.472, 0.183, 3.086, steel, 902)
  B.box(0, 4.997, -2.688, 12.496, 0.054, 3.151, zinc, 902)
  B.box(0, 4.864, -1.084, 12.421, 0.093, 0.066, oxide, 902)
  B.box(0, 2.284, -1.611, 2.482, 3.723, 0.118, zinc, 902)
  B.box(0, 2.216, -1.495, 2.316, 3.546, 0.121, tar)
  B.box(0, 2.191, -1.434, 2.148, 3.387, 0.083, 0x77817d, 902)
  B.box(0, 2.029, -1.372, 1.952, 3.056, 0.055, 0x586264, 902)
  B.box(0, 1.526, -1.308, 1.931, 0.074, 0.084, iron, 902)
  B.box(-0.712, 1.78, -1.279, 0.067, 0.384, 0.127, zinc, 902)
  B.box(0.19, 2.837, -1.317, 1.261, 0.55, 0.077, ink)
  stationId(B, q, 0.19, 2.837, -1.268, 0.289)
  B.box(0, 4.226, -1.471, 1.667, 0.134, 0.322, iron, 902)
  B.box(0, 4.192, -1.302, 1.556, 0.078, 0.049, light, 7)
  for (let s of [-1, 1]) {
    const x = s * 3.718
    B.box(x, 2.67, -1.625, 3.834, 3.66, 0.18, ink)
    for (let j = 0; j < 21; j++) {
      const h = 1.01 + j * 0.164
      B.quad(
        [x - 1.85, h, -1.287],
        [x + 1.85, h, -1.287],
        [x + 1.85, h + 0.154, -1.522],
        [x - 1.85, h + 0.154, -1.522],
        j % 3 ? 0x485053 : 0x464d51,
        902,
        3.7,
        0.253,
      )
      B.box(x, h, -1.278, 3.733, 0.041, 0.053, steel, 902)
    }
    for (let t of [-1.911, -0.604, 0.604, 1.911]) {
      B.box(x + t, 2.68, -1.248, 0.069, 3.742, 0.115, zinc, 902)
      for (let y of [1.14, 4.248]) B.box(x + t, y, -1.174, 0.043, 0.043, 0.032, tar, 902)
    }
    B.tube(s * 1.496, 0.38, -1.382, 0.141, 4.41, oxide, 902, 12)
    for (let j of [1.079, 2.616, 4.21]) {
      B.tube(s * 1.496, j, -1.382, 0.169, 0.142, iron, 902, 12)
      B.tube(s * 1.496, j + 0.086, -1.382, 0.181, 0.046, zinc, 902, 12)
    }
    // A roadside bollard and matching bracket lamp mark the short
    // walk to the mechanical plant.
    const lx = s * 7.44
    B.box(lx, 0.742, 0, 0.264, 1.513, 0.263, iron, 902)
    B.box(lx, 1.311, 0, 0.276, 0.151, 0.276, yellow, 903)
    B.tube(lx, 1.451, 0, 0.098, 3.227, steel, 902, 12, 0.064)
    B.beam([lx, 4.628, 0], [lx, 4.753, 0.977], 0.094, zinc, 902)
    B.beam([lx, 4.119, 0.011], [lx, 4.693, 0.627], 0.048, iron, 902)
    B.box(lx, 4.712, 0.935, 0.332, 0.105, 0.623, iron, 902)
    B.box(lx, 4.615, 0.935, 0.281, 0.093, 0.497, light, 7)
    for (let k = 0; k < 3 + (q.sector % 4); k++) {
      const x = s * (7.318 + 0.601 * k)
      const top = 0.735 + (k % 3) * 0.17
      B.tube(x, -0.092, -2.019, 0.214, top + 0.08, oxide, 902, 10)
      B.tube(x, top, -2.019, 0.242, 0.129, zinc, 902, 12)
      B.tube(x, top + 0.129, -2.019, 0.163, 0.085, iron, 902, 12, 0.102)
      B.tube(x, 0.137, -2.019, 0.244, 0.092, steel, 902, 12)
    }
  }
}
export function works(B, x, z, size) {
  if (Math.abs(z) < 49950 - size) return
  for (let q of headlands()) {
    if (q.x < x || q.x >= x + size || q.z < z || q.z >= z + size) continue
    refuge(B, q)
    flood(B, q)
  }
}
