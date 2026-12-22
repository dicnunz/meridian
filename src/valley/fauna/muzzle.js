import { smooth } from '../../land.js'
const { sin, cos, sqrt, abs, max, min, PI, pow } = Math
// Horizontal rows follow the overhang of the lip. In each wing the
// nostril curls down toward the centre and cuts into the nose pad.
// Keep the wet lower lip independent so it can shift in chewing.
export function muzzle(b) {
  b.joint = 2
  b.rest()
  const n = [12, 28, 76][b.level]
  const m = [8, 15, 33][b.level]
  const nose = 0xb46e65
  const rows = []
  for (let j = 0; j <= m; j++) {
    const f = j / m,
      p = 2 * f - 1
    const r = pow(max(0.001, 1 - p * p), 0.341)
    const w = 0.127 * r * (1 - 0.23 * p)
    const d = 0.109 * r
    rows.push([1.042 + 0.148 * f, w, d, 1.517 - 0.007 * p])
  }
  b.shell(rows, nose, 3, n, (x, y, z, a, j, c, s) => {
    const t = (2 * j) / m - 1
    const w = rows[j][1],
      d = rows[j][2]
    const offset = rows[j][3]
    const sign = Math.sign(s)
    const X = w * Math.sign(s) * pow(abs(s), 0.885)
    let Z = offset + d * Math.sign(c) * pow(abs(c), 0.724)
    let Y = y - 0.011 * c - 0.006 * s * s - 0.019 * smooth(0.52, 1, t) * abs(s)
    const dx = (abs(X) - 0.086) / 0.027
    const arch = 1.109 + 0.0122 * dx - 0.0079 * dx * dx
    const dy = (Y - arch) / 0.0141
    const dist = sqrt(dx * dx + dy * dy)
    const cavity = (1 - smooth(0.594, 1.138, dist)) * smooth(0.02, 0.45, c)
    const lip = (1 - smooth(0.023, 0.657, abs(dist - 1.18))) * smooth(0.02, 0.45, c)
    const cleft = (1 - smooth(0, 0.016, abs(X))) * smooth(0.53, 0.78, c)
    const depth = 0.031 * cavity - 0.0055 * lip + 0.0039 * cleft
    const tx = X - sign * depth * 0.47
    Z -= depth
    return [tx, Y, Z]
  })
  // A thin curved dark seal, between the two soft parts of the lip.
  const top = b.nodes.length
  b.shell(
    [
      [1.025, 0.055, 0.065, 1.488],
      [1.032, 0.104, 0.089, 1.489],
      [1.042, 0.113, 0.097, 1.498],
      [1.059, 0.118, 0.082, 1.487],
      [1.073, 0.092, 0.058, 1.472],
    ],
    0x42251e,
    24,
    max(10, n / 2),
    (x, y, z, a, j, c, s) => [x, y + 0.026 * s * s - 0.016 * c, z + 0.018 * c],
  )
  b.shell(
    [
      [1.002, 0.018, 0.024, 1.48],
      [1.006, 0.046, 0.059, 1.481],
      [1.013, 0.082, 0.077, 1.484],
      [1.019, 0.092, 0.086, 1.488],
      [1.025, 0.099, 0.093, 1.492],
      [1.032, 0.104, 0.106, 1.493],
      [1.037, 0.104, 0.097, 1.491],
      [1.052, 0.091, 0.079, 1.475],
      [1.084, 0.056, 0.052, 1.452],
    ],
    0x78554b,
    23,
    b.level === 2 ? 42 : b.level ? 18 : 9,
    (x, y, z, a, j, c, s) => [x, y + 0.021 * smooth(0.012, 0.106, abs(x)) - 0.003 * c, z],
  )
  // Map the depression in rest space. Cues move with the skinned
  // vertices, so highlights separate from pigment during a bite.
  const begin = top - (m + 1) * n
  for (let i = 0; i < m + 1; i++)
    for (let k = 0; k < n; k++) {
      const v = begin + i * n + k
      const theta = (k * 2 * PI) / n,
        c = cos(theta),
        s = sin(theta)
      const X = rows[i][1] * pow(abs(s), 0.885)
      const dx = (X - 0.086) / 0.027
      const dy = (b.pos[3 * v + 1] - (1.109 + 0.0122 * dx - 0.0079 * dx * dx)) / 0.0141
      b.mark(v, c > 0 ? sqrt(dx * dx + dy * dy) : 4, c, 0, 0)
    }
}
