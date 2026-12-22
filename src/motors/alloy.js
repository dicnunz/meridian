// All dimensions are in metres. +Z is the leading axle. The spindle
// follows the steering rack while the caliper stays fixed to the knuckle.
const { sin, cos, PI } = Math,
  tau = 2 * PI
export const tyreId = 110,
  rough = 111,
  cut = 112,
  rotor = 113,
  caliper = 114,
  sidewall = 115,
  spokeId = 116,
  rubber = 117,
  bolt = 118,
  yoke = 119
const outline = (arr) => arr.map((v, i) => i)
const rollingRadii = [0.246, 0.222, 0.238, 0.228, 0.243, 0.264, 0.255, 0.253]
const finishes = [0x87909a, 0x696862, 0x959594, 0x555963, 0x555758, 0x56545a, 0x93949c, 0x4e5861]
const liners = [0x34383c, 0x484640, 0x434447, 0x623525, 0x443831, 0xb62916, 0x47454a, 0xdb852a]
export function axle(B, s, e, w, variant, grade = 2) {
  const count = [5, 6, 10, 5, 6, 5, 8, 7][variant]
  const r = rollingRadii[variant]
  const dark = finishes[variant],
    pickup = variant === 1,
    contrast = variant === 5 || variant === 7
  const x = w - 0.015,
    z = 1.44 * e,
    track = pickup ? 0.253 : variant === 5 && e < 0 ? 0.286 : 0.248
  const full = grade >= 2,
    fine = grade >= 3
  const N = fine ? 72 : full ? 48 : 20,
    inner = fine ? 56 : full ? 32 : 16
  const point = (t, a, h) => [s * (x + h), 0.37 + a * cos(t), z + a * sin(t)]
  function rim(profile, col, id = rough, n = N) {
    B.patch(n, outline(profile), (u, i) => point(tau * u, ...profile[i]), col, id, true)
  }
  function segment(t0, t1, profile, col, id = caliper, n = 9) {
    B.patch(
      n,
      outline(profile),
      (u, i) => {
        const [a, h, end = 0] = profile[i]
        return point(t0 + end + (t1 - t0 - 2 * end) * u, a, h)
      },
      col,
      id,
    )
    for (const t of [0, 1]) {
      const [a, h] = profile.reduce(
        (c, [a, h]) => [c[0] + a / profile.length, c[1] + h / profile.length],
        [0, 0],
      )
      for (let i = 1; i < profile.length; i++) {
        const v = (j) => {
          const [rad, off, d = 0] = profile[j]
          return point(t ? t1 - d : t0 + d, rad, off)
        }
        if (profile.length < 3) continue
        const c = point(t ? t1 - 0.001 : t0 + 0.001, a, h)
        B.triangle(c, v(i - 1), v(i), col, id)
      }
    }
  }
  // Shoulder roll and a slight sidewall bulge outside the wheel barrel.
  rim(
    full
      ? [
          [r - 0.014, -track + 0.032],
          [r + 0.031, -track + 0.005],
          [0.323, -track - 0.004],
          [0.349, -track + 0.008],
          [0.363, -track + 0.021],
          [0.369, -track + 0.035],
          [0.37, -track + 0.068],
          [0.37, -0.087],
          [0.369, -0.046],
          [0.365, -0.032],
          [0.359, -0.018],
          [0.35, -0.009],
          [0.337, -0.002],
        ]
      : [
          [r, -track],
          [0.343, -track],
          [0.37, -track + 0.04],
          [0.37, -0.039],
          [0.337, -0.002],
        ],
    0x2b2b2e,
    tyreId,
  )
  // Keep this band separate for the moulded sidewall.
  const wall = B.uv.length
  rim(
    full
      ? [
          [0.337, -0.002],
          [0.323, 0.002],
          [0.303, 0.004],
          [r + 0.017, 0.002],
          [r + 0.007, -0.001],
          [r, -0.008],
        ]
      : [
          [0.337, -0.002],
          [r, -0.008],
        ],
    0x242329,
    sidewall,
  )
  if (pickup || variant === 4) for (let i = wall; i < B.uv.length; i += 2) B.uv[i] += 2
  if (full) {
    for (const [a, h] of [
      [0.337, -0.002],
      [r + 0.014, 0.002],
    ]) {
      rim(
        [
          [a + 0.0016, h],
          [a + 0.0004, h + 0.002],
          [a - 0.001, h + 0.0014],
          [a - 0.002, h],
        ],
        0x343438,
        rubber,
        inner,
      )
    }
  }
  // Barrel, rear backplate, machined lip, deep return.
  rim(
    [
      [r - 0.01, -0.015],
      [r - 0.009, -track + 0.039],
      [0.01, -track + 0.038],
    ],
    0x171719,
    rubber,
    inner,
  )
  rim(
    full
      ? [
          [r + 0.004, -0.013],
          [r + 0.003, -0.003],
          [r + 0.001, 0.002],
          [r - 0.003, 0.004],
          [r - 0.006, 0.003],
          [r - 0.008, 0],
          [r - 0.01, -0.008],
          [r - 0.013, -0.019],
          [r - 0.013, -0.028],
        ]
      : [
          [r, -0.012],
          [r, 0.004],
          [r - 0.012, -0.007],
          [r - 0.015, -0.024],
        ],
    0xa9abb0,
    cut,
  )
  const disk = r * (pickup ? 0.762 : 0.813),
    face = -0.078
  rim(
    [
      [disk - 0.027, face - 0.031],
      [disk, face - 0.029],
      [disk, face - 0.004],
      [disk - 0.002, face],
      [0.095, face],
    ],
    0x727473,
    rotor,
    inner,
  )
  rim(
    [
      [0.097, face],
      [0.088, face + 0.006],
      [0.066, face + 0.01],
      [0.057, face + 0.025],
      [0.003, face + 0.025],
    ],
    0x313338,
    rough,
    inner,
  )
  // Sculpted caliper behind the spokes. It turns with the axle but
  // must never rotate with the wheel.
  const clock = (e > 0 ? -1 : 1) * 1.416
  const h = face + 0.033
  if (full) {
    segment(
      clock - 0.419,
      clock + 0.419,
      [
        [disk - 0.039, h - 0.068, 0.074],
        [disk + 0.008, h - 0.068, 0.019],
        [disk + 0.018, h - 0.043, 0],
        [disk + 0.018, h - 0.012, 0.012],
        [disk + 0.012, h - 0.003, 0.032],
        [disk - 0.024, h, 0.036],
        [disk - 0.04, h - 0.003, 0.046],
        [disk - 0.054, h - 0.014, 0.084],
        [disk - 0.054, h - 0.047, 0.084],
        [disk - 0.039, h - 0.068, 0.074],
      ],
      liners[variant],
    )
    segment(
      clock - 0.379,
      clock + 0.379,
      [
        [disk - 0.018, h + 0.001, 0],
        [disk + 0.004, h, 0.018],
        [disk + 0.003, h + 0.004, 0.032],
        [disk - 0.02, h + 0.004, 0.019],
      ],
      contrast ? 0xb72e1c : 0x3f4143,
    )
    for (const k of [-1, 0, 1]) {
      const c = clock + 0.132 * k
      segment(
        c - 0.019,
        c + 0.019,
        [
          [disk - 0.014, h + 0.0049],
          [disk + 0.002, h + 0.0049],
        ],
        contrast ? 0xfaf4e8 : 0xa3a59e,
        yoke,
        2,
      )
    }
  }
  // The open space between spokes goes all the way to the brake disc.
  // Rounded side flanks, a polished face and a swept, concave root.
  const depth = (t) => 0.0045 - 0.021 * (1 - t) ** 2 + 0.009 * sin(t * PI) - 0.018 * t ** 5
  const cap = contrast ? 0.074 : pickup ? 0.095 : 0.078
  const split = variant === 5 || variant === 0 || variant === 3 || variant === 4
  function spoke(theta, branch) {
    const a = split ? 0.064 : pickup ? 0.086 : 0.068
    const b = r - 0.009
    function band(t, u, h) {
      const radius = a + (b - a) * t
      const shift = branch * (0.011 + 0.024 * t * t)
      const sweep = (pickup ? 0.029 : variant % 2 ? 0.125 : -0.093) * t * t
      const width = split
        ? 0.0157 - 0.0069 * t + 0.0029 * t ** 12
        : pickup
          ? 0.0428 - 0.003 * t + 0.012 * t ** 12
          : 0.021 + 0.0044 * cos(t * tau)
      const angle = theta + sweep + (u * width + shift) / radius
      return point(angle, radius, depth(t) + h - 0.005 * u * u)
    }
    if (!full) {
      B.patch(3, 1, (t, v) => band(t, v * 2 - 1, 0), dark, spokeId)
      return
    }
    const path = fine ? [0, 0.148, 0.31, 0.57, 0.77, 0.86, 0.94, 1] : [0, 0.192, 0.44, 0.71, 0.914, 1]
    for (const flank of [-1, 1]) {
      const shape = [
        [1.06, -0.031],
        [1.15, -0.014],
        [1.082, -0.004],
        [0.855, -0.0003],
        [0.532, 0],
      ]
      B.patch(path, outline(shape), (t, j) => band(t, flank * shape[j][0], shape[j][1]), dark, spokeId)
    }
    const strip = contrast || variant === 2
    B.patch(
      path,
      [-0.533, -0.16, 0.533],
      (t, u) => band(t, u, 0),
      strip ? 0xb1b4bb : dark,
      strip ? cut : spokeId,
    )
    if (fine) B.patch(path, 1, (t, u) => band(t, u * 2.12 - 1.06, -0.031), 0x292d31, rough)
  }
  for (let j = 0; j < count; j++) {
    const a = (tau * j) / count + PI * 0.042
    spoke(a, split ? 1 : 0)
    if (split) spoke(a, -1)
  }
  // Centre hub, five recessed wheel fasteners and a tiny chamfered cap.
  rim(
    [
      [cap, -0.045],
      [cap, -0.013],
      [cap - 0.009, -0.007],
      [0.041, -0.006],
      [0.032, -0.004],
      [0.001, -0.004],
    ],
    dark,
    spokeId,
    inner,
  )
  rim(
    [
      [0.035, -0.006],
      [0.034, 0.002],
      [0.032, 0.004],
      [0.031, 0.003],
    ],
    0x9a9b9b,
    cut,
    inner,
  )
  rim(
    [
      [0.031, 0.003],
      [0.026, 0.004],
      [0.001, 0.005],
    ],
    0x202224,
    rough,
    inner,
  )
  if (!full) return
  for (let j = 0; j < (pickup ? 6 : 5); j++) {
    const angle = (tau * j) / (pickup ? 6 : 5) + 0.103
    const cyl = (u, v) => {
      const [radius, offset] = v
      const [a, b, c] = point(angle, cap - 0.023, offset)
      return [a, b + radius * cos(tau * u), c + radius * sin(tau * u)]
    }
    const socket = [
      [0.014, -0.013],
      [0.013, -0.003],
      [0.011, -0.002],
      [0.007, -0.004],
    ]
    B.patch(9, outline(socket), (u, i) => cyl(u, socket[i]), 0x121417, rubber, true)
    const hex = [
      [0.008, -0.005],
      [0.009, 0.001],
      [0.007, 0.002],
      [0.0001, 0.0025],
    ]
    B.patch(6, outline(hex), (u, i) => cyl(u, hex[i]), 0x919191, bolt, true)
  }
  for (const k of [-1, 1]) {
    const p = (y, a) => [s * (x + 0.0057), 0.37 + y, z + a * k]
    B.quad(p(0.017, 0.001), p(-0.006, 0.019), p(-0.011, 0.019), p(0.006, 0.001), 0xd5cabe, cut)
  }
  if (fine) {
    const valve = point(0.608, r - 0.019, 0.003)
    B.rod(point(0.608, r - 0.011, -0.024), valve, 0.006, 0x1b1918, rubber, 8, 0.004)
    B.oval(...valve, 0.005, 0.005, 0.005, 0x57575b, bolt, 8, 3)
  }
}

// Preserve rim size and spoke pattern on the middle band without retaining
// the caliper model, hex sockets and the two returns of every cast.
export function wheelAtSpeed(B, s, e, w, variant) {
  const r = rollingRadii[variant],
    n = 18
  const side = (u, a, h) => [s * (w - 0.015 + h), 0.37 + a * cos(tau * u), 1.44 * e + a * sin(tau * u)]
  const ring = (profile, col, id, n = 18) => {
    B.patch(n, outline(profile), (u, j) => side(u, ...profile[j]), col, id, true)
  }
  ring(
    [
      [0.28, -0.242],
      [0.356, -0.21],
      [0.37, -0.166],
      [0.37, -0.042],
      [0.34, -0.002],
      [r, 0],
    ],
    0x27262a,
    rubber,
    n,
  )
  ring(
    [
      [r, 0.001],
      [r - 0.015, 0.002],
    ],
    0x909397,
    cut,
    n,
  )
  ring(
    [
      [r - 0.014, 0.001],
      [r - 0.015, -0.042],
      [0.003, -0.042],
    ],
    0x303134,
    rough,
    n,
  )
  const count = [6, 6, 10, 6, 6, 5, 8, 7][variant]
  const width = ((variant === 5 ? 0.173 : variant === 1 ? 0.28 : 0.221) * 6) / count
  for (let j = 0; j < count; j++) {
    const angle = j / count + 0.021
    B.patch(
      1,
      1,
      (u, v) =>
        side(
          angle + (v - 0.5) * (u ? 0.171 : 0.392) * width + 0.019 * u,
          u ? r - 0.012 : 0.041,
          u ? -0.003 : -0.012,
        ),
      variant === 5 ? 0x9da3ac : finishes[variant],
      spokeId,
    )
  }
  ring(
    [
      [0.057, -0.015],
      [0.001, -0.011],
    ],
    0x58595d,
    spokeId,
    8,
  )
}
