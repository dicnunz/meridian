// Bottlegreen serge, cut brass cap badge, piping and cuffs of the BME.
// The conductor uses the same fifteen-joint frame as the street clothes.
const ink = 0x13242a,
  cloth = 0x163e36,
  high = 0x215247,
  black = 0x1a1c1e,
  band = 0x37241c,
  braid = 0xd3a24f,
  gold = 0xffce70,
  collar = 0xe9d8b7,
  scarlet = 0xa13e26
const { sin, cos, PI } = Math
export const drivers = [14, 5, 7, 19, 10, 16, 1]
export const cabCostume = 1200

export function motorman() {
  return {
    crew: true,
    wheelhouse: true,
    cap: hat,
    jacket: cloth,
    trim: ink,
    pants: 0x1c2b2a,
    fineHands: true,
    fittings,
  }
}
function hat(b) {
  const near = b.level === 2,
    n = near ? 44 : b.level ? 20 : 9
  // A crown pitched up in front and pinched under the braid.
  b.shell(
    [
      [0.154, 0.091, 0.119, -0.009, 0, 0.61],
      [0.157, 0.096, 0.122, -0.009],
      [0.213, 0.101, 0.129, -0.008],
      [0.233, 0.12, 0.15, -0.002],
      [0.244, 0.121, 0.151, 0.001],
      [0.25, 0.112, 0.14, 0.001],
      [0.263, 0.093, 0.112, 0.001],
      [0.268, 0.006, 0.009, 0.001],
    ],
    cloth,
    4,
    n,
    (x, y, z) => [x, y + z * (y > 0.219 ? 0.189 : 0.067), z],
  )
  b.shell(
    [
      [0.154, 0.092, 0.124, -0.008],
      [0.159, 0.098, 0.124, -0.008],
      [0.185, 0.101, 0.127, -0.006],
      [0.194, 0.102, 0.128, -0.006],
    ],
    black,
    4,
    n,
    (x, y, z) => [x, y + z * 0.064, z],
  )
  b.ellipse(0, 0.159, 0.121, 0.099, 0.008, 0.077, black, 5, n, near ? 6 : 3)
  if (!b.level) {
    b.ellipse(0, 0.191, 0.125, 0.018, 0.022, 0.005, braid, 5, 7, 3)
    return
  }
  b.shell(
    [
      [0.19, 0.104, 0.131, -0.006],
      [0.198, 0.103, 0.131, -0.006],
    ],
    braid,
    5,
    n,
    (x, y, z) => [x, y + z * 0.064, z],
  )
  b.shell(
    [
      [0.239, 0.122, 0.152, 0.0001],
      [0.241, 0.122, 0.152, 0.0001],
    ],
    braid,
    5,
    n,
    (x, y, z) => [x, y + z * 0.189, z],
  )
  for (let side of [-1, 1]) {
    b.ellipse(0.088 * side, 0.176, 0.057, 0.008, 0.007, 0.007, gold, 5, 12, 6)
    let prev
    for (let k = 0; k < (near ? 21 : 7); k++) {
      const t = k / (near ? 20 : 6),
        a = 1.112 * t
      const q = [0.103 * side * sin(a), 0.18 + 0.013 * Math.pow(t, 2) - 0.014 * t, 0.132 * cos(a) - 0.004]
      if (prev) b.beam(prev, q, 0.0027, 0.0028, braid, 5)
      prev = q
    }
  }
  b.ellipse(0, 0.222, 0.131, 0.021, 0.021, 0.006, braid, 5, near ? 23 : 9, near ? 12 : 6)
  b.ellipse(0, 0.222, 0.135, 0.016, 0.016, 0.004, ink, 4, near ? 19 : 8, near ? 9 : 4)
  if (!near) return
  for (let i = 0; i < 8; i++) {
    let a = i * PI * 0.25
    b.beam([0, 0.222, 0.139], [0.014 * cos(a), 0.222 + 0.014 * sin(a), 0.139], 0.001, 0.001, gold, 5, 5)
  }
  b.ellipse(0, 0.222, 0.139, 0.005, 0.005, 0.002, gold, 5, 11, 6)
  for (let side of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      let a = 0.231 - 0.006 * j
      b.beam(
        [0.019 * side, a, 0.134],
        [side * (0.05 - j * 0.006), a + 0.007, 0.121 + j * 0.002],
        0.002,
        0.0015,
        braid,
        5,
        6,
      )
    }
  }
}

function fittings(b, id) {
  const fine = b.level === 2,
    n = fine ? 23 : 9
  b.joint = 0
  const button = (x, y, z, r = 0.009) => {
    b.ellipse(x, y, z, r, r, r * 0.45, braid, 5, fine ? 13 : 7, fine ? 7 : 3)
    if (fine) {
      b.ellipse(x, y, z + r * 0.32, r * 0.71, r * 0.71, r * 0.234, gold, 5, 11, 5)
      b.ellipse(x, y, z + r * 0.52, r * 0.48, r * 0.48, r * 0.117, braid, 5, 8, 4)
    }
  }
  // The band of the stand collar folds back over the placket.
  b.shell(
    [
      [0.525, 0.074, 0.073, 0.013],
      [0.55, 0.074, 0.067, 0.012],
      [0.561, 0.082, 0.078, 0.012],
      [0.566, 0.079, 0.073, 0.012],
      [0.568, 0.059, 0.053, 0.011],
    ],
    collar,
    3,
    n,
  )
  if (!b.level) return
  for (let s of [-1, 1]) {
    b.beam([s * 0.013, 0.516, 0.107], [s * 0.067, 0.501, 0.099], 0.013, 0.004, high, 4)
    b.beam([s * 0.015, 0.514, 0.11], [s * 0.066, 0.502, 0.099], 0.0018, 0.004, braid, 5)
    b.beam([s * 0.088, 0.496, -0.004], [s * 0.209, 0.482, 0.016], 0.033, 0.009, ink, 4, 9)
    b.beam([s * 0.101, 0.506, 0.028], [s * 0.212, 0.482, 0.044], 0.0028, 0.002, braid, 5)
    b.beam([s * 0.105, 0.504, -0.035], [s * 0.221, 0.481, -0.017], 0.0028, 0.002, braid, 5)
    b.ellipse(s * 0.175, 0.493, 0.015, 0.011, 0.006, 0.011, braid, 5, 10, 5)
    for (let h of [0, 1, 2, 3, 4]) {
      let y = 0.062 + h * 0.079,
        z = [0.126, 0.122, 0.124, 0.13, 0.134][h]
      button(s * 0.05, y, z)
    }
    // Patch pockets and extra stitching at the waist.
    b.beam([s * 0.073, 0.347, 0.139], [s * 0.15, 0.346, 0.091], 0.015, 0.007, ink, 4)
    b.beam([s * 0.073, 0.344, 0.146], [s * 0.15, 0.343, 0.097], 0.002, 0.004, high, 4)
    button(0.099 * s, 0.338, 0.128, 0.006)
  }
  b.ellipse(0, 0.518, 0.11, 0.017, 0.022, 0.009, scarlet, 4, 12, 6)
  b.beam([0, 0.501, 0.114], [0.002, 0.368, 0.151], 0.015, 0.006, scarlet, 4, 12)
  b.beam([0, 0.472, 0.124], [0.003, 0.344, 0.149], 0.002, 0.0011, braid, 5)
  b.joint = 1
  b.shell(
    [
      [-0.017, 0.19, 0.14],
      [-0.014, 0.196, 0.143],
      [0.015, 0.195, 0.139],
      [0.021, 0.181, 0.131],
    ],
    band,
    4,
    n,
  )
  b.box(0, 0.005, 0.145, 0.061, 0.041, 0.009, braid, 5)
  b.box(0, 0.005, 0.153, 0.051, 0.031, 0.004, ink, 4)
  b.ellipse(0, 0.005, 0.155, 0.012, 0.012, 0.003, gold, 5, 10, 6)
  b.joint = 0
  // Small lapel plate and the braided watch chain.
  b.rest(-0.106, 0.399, 0.1265, 0, -0.325, 0)
  b.box(0, 0, 0, 0.079, 0.025, 0.008, braid, 5)
  if (fine) {
    b.box(0, 0, 0.004, 0.074, 0.019, 0.003, ink, 4)
    for (let j = 0; j < 6; j++)
      b.box((j - 2.5) * 0.009, 0.002, 0.006, 0.006, 0.008 - ((j + id) % 3) * 0.002, 0.003, collar, 3)
  }
  b.rest()
  if (fine) {
    let p
    for (let i = 0; i < 42; i++) {
      let u = i / 41
      let v = [0.047 + 0.076 * u, 0.309 - 0.37 * u + 0.215 * u * u, 0.133 - u * 0.071 + 0.028 * sin(u * PI)]
      if (p) b.beam(p, v, 0.0018, 0.0018, i % 2 ? gold : braid, 5, 5)
      p = v
    }
  }
  for (let j = 0; j < 2; j++) {
    b.joint = 10 + j * 3
    for (let i = 0; i < 3; i++) {
      let y = -0.213 + 0.017 * i
      b.shell(
        [
          [y, 0.056, 0.061 + i * 0.002],
          [y + 0.003, 0.057, 0.062 + i * 0.002],
          [y + 0.009, 0.056, 0.061 + i * 0.002],
        ],
        i === 2 ? gold : braid,
        5,
        fine ? 32 : 15,
      )
    }
    b.shell(
      [
        [-0.228, 0.052, 0.058],
        [-0.236, 0.053, 0.059],
        [-0.251, 0.05, 0.056],
        [-0.268, 0.045, 0.051],
        [-0.27, 0.043, 0.05],
        [-0.266, 0.031, 0.034],
      ],
      collar,
      3,
      n,
    )
    b.ellipse(j ? 0.047 : -0.047, -0.247, 0.012, 0.006, 0.006, 0.006, braid, 5, 11, 6)
  }
}
