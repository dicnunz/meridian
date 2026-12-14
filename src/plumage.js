import { Figure } from './figure.js'
const tau = Math.PI * 2,
  black = 0x14171a
const plumage = [
  // Breast, coverts, tips, mantle, neck, bill, feet
  [0xe6e3dc, 0x929da6, 0x272b2e, 0xd1d5d4, 0xf6efe1, 0xf3af38, 0xaf7654],
  [0x75777e, 0x535862, 0x23282e, 0x717482, 0x294f53, 0x383533, 0x9a4c50],
  [0x383331, 0x393c3c, 0x222327, 0x52473c, 0x46433c, 0x645341, 0x392e22],
]
// +Z points toward the beak, X runs between the wing tips. A swept
// leading edge and overlapping primaries describe the outline in a bank.
function wing(B, s, type, near, upper, dark, back) {
  const span = type === 1 ? 0.77 : 1
  const wing = (x, y, z) => [s * x * span, y, z]
  const profile = near
    ? [
        [0.036, 0.028, 0.125, -0.141],
        [0.118, 0.051, 0.126, -0.166],
        [0.243, 0.04, 0.138, -0.108],
        [0.342, 0.031, 0.166, -0.081],
        [0.448, 0.014, 0.165, -0.046],
        [0.569, 0.017, 0.112, -0.078],
        [0.677, 0.021, 0.016, -0.087],
        [0.741, 0.015, -0.057, -0.091],
        [0.793, 0.011, -0.105, -0.116],
      ]
    : [
        [0.059, 0.027, 0.114, -0.159],
        [0.292, 0.044, 0.162, -0.076],
        [0.494, 0.026, 0.126, -0.054],
        [0.767, 0, -0.098, -0.119],
      ]
  function panel(a, b, c, d, col, m = 1) {
    const start = B.pos.length / 3
    for (const point of [a, b, c, d]) B.vertex(...point, col, m)
    B.index.push(start, start + 1, start + 2, start + 2, start + 3, start)
  }
  for (let j = 1; j < profile.length; j++) {
    const p = profile[j - 1],
      q = profile[j]
    const at = (p, v) =>
      wing(p[0], p[1] + (near ? 0.023 : 0) * Math.sin(Math.PI * v), p[2] + v * (p[3] - p[2]))
    const n = near ? 4 : 1
    for (let k = 0; k < n; k++) {
      const u = k / n,
        v = (k + 1) / n
      const col = q[0] > 0.654 ? dark : k === 0 ? back : upper
      panel(at(p, u), at(q, u), at(q, v), at(p, v), col)
    }
    if (!near) continue
    for (let k = 0; k < 3; k++) {
      const feather = (l, f) => {
        const h = Math.min(1, l)
        const x = p[0] * (1 - h) + q[0] * h
        const y = p[1] * (1 - h) + q[1] * h
        const z = p[3] * (1 - h) + q[3] * h
        const tip = x > 0.426,
          sweep = tip ? 0.109 : 0.039
        const length = (tip ? 0.123 : 0.066) * Math.min(1, (0.82 - x) * 5.8)
        return wing(
          x + f * sweep * Math.min(1, (0.848 - x) * 5.9),
          y + 0.013 * (1 - f) - 0.009 * f + 0.002 * k,
          z + 0.043 - f * length,
        )
      }
      if (q[0] > 0.77) continue
      const col = q[0] > 0.573 ? dark : q[0] > 0.341 ? upper : back
      const u = k / 3,
        v = (k + 1.025) / 3
      panel(feather(u, 0), feather(v, 0), feather(v - 0.047, 1), feather(u + 0.058, 0.94), col)
      if (type === 0 && q[0] > 0.641)
        panel(
          feather(u + 0.059, 0.819),
          feather(v - 0.079, 0.864),
          feather(v - 0.053, 0.984),
          feather(u + 0.064, 0.93),
          0xe4dfd1,
        )
    }
  }
}
export function birdGeometry(type, near) {
  const [breast, upper, dark, back, neck, bill, feet] = plumage[type]
  const B = new Figure(near ? 1 : 0)
  const pigeon = type === 1
  if (!near) B.ellipse(0, -0.009, 0.0, 0.084, 0.084, 0.213, breast, 0, 6, 3)
  if (near) {
    // Cross sections run from the root of the tail to the keel, with a
    // fuller breast and a thin transition into the hackles above.
    B.rest(0, 0, 0, Math.PI * 0.5)
    B.shell(
      [
        [-0.259, 0.016, 0.016, -0.032],
        [-0.223, 0.035, 0.024, -0.027],
        [-0.144, 0.065, 0.039, -0.014],
        [-0.088, 0.077, 0.056, -0.006],
        [-0.029, 0.088, 0.077],
        [0.048, 0.091, 0.096, 0.003],
        [0.117, 0.081, 0.084, -0.008],
        [0.164, 0.067, 0.062, -0.023],
        [0.192, 0.046, 0.045, -0.037],
        [0.211, 0.02, 0.023, -0.051],
        [0.214, 0.001, 0.002, -0.058],
      ],
      breast,
      0,
      16,
    )
    B.rest()
    B.shell(
      [
        [-0.013, 0.061, 0.071, 0.119],
        [0.009, 0.072, 0.081, 0.122],
        [0.067, 0.065, 0.088, 0.126],
        [0.111, 0.051, 0.068, 0.152],
        [0.136, 0.038, 0.058, 0.17],
        [0.146, 0.011, 0.029, 0.181],
      ],
      neck,
      0,
      15,
    )
    for (let s of [-1, 1]) {
      B.rest(s * 0.069, 0.003, -0.007, Math.PI * 0.5)
      B.shell(
        [
          [-0.267, 0.003, 0.007, -0.029, -s * 0.019],
          [-0.196, 0.012, 0.026, -0.016, -s * 0.006],
          [-0.117, 0.027, 0.044, -0.007],
          [0.011, 0.037, 0.068, -0.005],
          [0.062, 0.031, 0.056, -0.013],
          [0.102, 0.021, 0.032, -0.022],
          [0.116, 0.002, 0.004, -0.023],
        ],
        upper,
        0,
        11,
      )
      B.rest()
      if (pigeon) {
        for (let i = 0; i < 2; i++) {
          const x = s * (0.097 - 0.004 * i),
            z = -0.059 - 0.039 * i
          B.beam([x, 0.033, z + 0.023], [x, -0.007, z - 0.014], 0.007, 0.011, dark, 0, 6)
        }
      }
      if (pigeon) {
        B.ellipse(s * 0.054, 0.08, 0.112, 0.018, 0.038, 0.046, 0x443951, 0, 8, 4)
        B.ellipse(s * 0.062, 0.059, 0.127, 0.012, 0.046, 0.042, 0x265452, 0, 8, 4)
      }
      B.beam([s * 0.033, -0.051, -0.043], [s * 0.032, -0.137, -0.067], 0.012, 0.013, feet, 3, 6)
      B.beam([s * 0.032, -0.137, -0.067], [s * 0.043, -0.203, -0.018], 0.009, 0.01, feet, 3, 6)
      for (let j = -1; j <= 1; j++)
        B.beam(
          [s * 0.043, -0.202, -0.018],
          [s * 0.043 + j * 0.027, -0.205, 0.028 - Math.abs(j) * 0.013],
          0.004,
          0.005,
          feet,
          3,
          5,
        )
      B.beam([s * 0.043, -0.201, -0.018], [s * 0.048, -0.208, -0.052], 0.004, 0.004, feet, 3, 5)
    }
  }
  const h = pigeon ? 0.128 : 0.105,
    z = pigeon ? 0.184 : 0.208
  B.ellipse(0, h, z, 0.061, 0.064, 0.083, pigeon ? 0x515866 : neck, 2, near ? 15 : 6, near ? 10 : 3)
  if (near) {
    for (let s of [-1, 1]) {
      B.ellipse(s * 0.056, h + 0.012, z + 0.026, 0.005, 0.01, 0.01, pigeon ? 0xc6843e : 0xc39d4c, 2, 8, 5)
      B.ellipse(s * 0.059, h + 0.012, z + 0.027, 0.003, 0.006, 0.006, black, 2, 7, 4)
      B.ellipse(s * 0.061, h + 0.015, z + 0.029, 0.002, 0.0021, 0.0021, 0xedece4, 2, 6, 3)
    }
    const len = pigeon ? 0.7 : 1
    const end = z + 0.066 + 0.109 * len
    B.rest(0, h, z + 0.066, Math.PI * 0.5)
    B.shell(
      [
        [0, 0.021, 0.014, -0.004],
        [0.034 * len, 0.017, 0.011, -0.001],
        [0.072 * len, 0.013, 0.009, 0.001],
        [0.092 * len, 0.011, 0.008, 0.003],
        [0.104 * len, 0.006, 0.006, 0.008],
        [0.109 * len, 0.001, 0.002, 0.014],
      ],
      bill,
      2,
      11,
    )
    B.shell(
      [
        [0.001, 0.021, 0.009, 0.017],
        [0.046 * len, 0.014, 0.006, 0.017],
        [0.078 * len, 0.011, 0.008, 0.017],
        [0.101 * len, 0.001, 0.002, 0.017],
      ],
      bill,
      2,
      9,
    )
    B.rest()
    for (let s of [-1, 1]) {
      B.ellipse(s * 0.016, h + 0.003, z + 0.066 + 0.041 * len, 0.002, 0.002, 0.008, 0x824227, 2, 6, 4)
      B.beam(
        [s * 0.019, h - 0.009, z + 0.068],
        [s * 0.009, h - 0.012, end - 0.012],
        0.001,
        0.001,
        0x5e3a27,
        2,
        6,
      )
    }
    if (type === 0) B.ellipse(0, h - 0.018, end - 0.033, 0.012, 0.008, 0.013, 0xad4021, 2, 7, 4)
    else if (pigeon) B.ellipse(0, h + 0.017, z + 0.084, 0.018, 0.009, 0.019, 0xccc5bd, 2, 7, 4)
  }
  for (let s of [-1, 1]) wing(B, s, type, near, upper, dark, back)
  const n = near ? 11 : 2
  for (let k = 0; k < n; k++) {
    let u = (k + 0.5) / n - 0.5
    const tail = (v, w) => [
      (u + w / n) * (0.073 + v * 0.139),
      0.021 + v * 0.037 + 0.013 * Math.cos(u * tau * 0.58),
      -0.146 - v * (0.212 - 0.038 * Math.abs(u)),
    ]
    const start = B.pos.length / 3
    for (const p of [tail(0, -0.5), tail(0, 0.5), tail(1, 0.536), tail(1, -0.536)])
      B.vertex(...p, type === 0 ? breast : dark, 0)
    B.index.push(start, start + 1, start + 3, start + 3, start + 1, start + 2)
  }
  return B.finish()
}
