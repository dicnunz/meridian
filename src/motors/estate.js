import {
  seq,
  blend,
  plus,
  bead,
  cos,
  sin,
  PI,
  tau,
  sides,
  ease,
  paint,
  metal,
  polished,
  white,
  rubber,
  trim,
} from './form.js'

// Extend a folded blade from the painted roof, a second black underside,
// and the high stop lamp over the centre of the glass.
function cap(d) {
  const { B, roof, high, hatch, fine } = d
  const n = fine ? 26 : 8
  const shell = (x, t, h = 0) => {
    const p = roof(0.063, x)
    const width = 1 - (0.033 + 0.031 * t) * t
    const length = high ? 0.286 : hatch ? 0.319 : 0.265
    const sag = (high ? 0.016 : 0.037) * t - 0.01 * sin(t * PI)
    const curl = x ** 6 * 0.013
    return [p[0] * width, p[1] + h - sag - curl * t, p[2] - length * t + 0.062 * x ** 6 * t]
  }
  const cut = seq(n, -1, 1)
  const end = [
    [0, -0.012],
    [0.091, 0.004],
    [0.418, 0.009],
    [0.947, 0.006],
    [1, 0],
    [1.006, -0.014],
    [0.941, -0.019],
  ]
  const edge = (x, i) => shell(x, ...end[i])
  B.patch(
    cut,
    fine ? [0, 1, 2, 3, 4, 5, 6] : [0, 3, 5, 6],
    edge,
    hatch ? 0x272c31 : white,
    hatch ? 60 : paint,
  )
  const foot = (x, j) => {
    if (j === 2) return edge(x, 6)
    if (j === 1) return shell(x, 0.891, -0.042)
    return d.screen(-1, x, 0.946, 0.007)
  }
  B.patch(cut, [0, 1, 2], foot, rubber, 60)
  for (const s of sides) {
    const corners = [...end.map((_, i) => edge(s, i)), foot(s, 1), foot(s, 0)]
    for (let j = 1; j < corners.length - 1; j++)
      B.triangle(corners[0], corners[j], corners[j + 1], trim, 60)
  }
  B.patch(
    fine ? 12 : 4,
    1,
    (u, v) => plus(foot((u - 0.5) * 0.679, 1), 0, 0.007 + v * 0.011, -0.019),
    0xb62220,
    128,
  )
  if (fine) {
    const seam = cut.map((x) => plus(edge(x, 0), 0, 0.014, 0))
    bead(B, seam, 0.0027, 0x171a1d, 0, 5)
    for (const s of sides) {
      bead(
        B,
        seq(16).map((t) => d.screen(-1, s * 0.94, t, 0.003)),
        0.0025,
        rubber,
        0,
        5,
      )
    }
  }
}
function rack(d) {
  const { B, roof, high, fine } = d
  const rail = high ? 0.091 : 0.067
  const shape = (a, s, off, up) => {
    const [x, y, z] = roof(a, s * 0.814)
    const lift = ease(0.046, 0.164, a) * (1 - ease(0.837, 0.954, a))
    return [x + s * off, y + 0.0036 + (up + 0.556 * rail) * (0.17 + 0.83 * lift), z]
  }
  const foot = (s, a, delta = 0.061) => {
    const course = [
      [-1, -0.004],
      [-0.95, 0.013],
      [-0.798, 0.031],
      [-0.511, 0.045],
      [0, 0.057],
      [0.661, 0.038],
      [0.946, 0.025],
      [1, -0.007],
    ]
    const at = (i, t) => {
      const [r, h] = course[i]
      const span = a + delta * r
      const p = roof(span, s * 0.814)
      const y = (h * rail) / 0.061
      return [p[0] + s * t * (0.045 - (0.017 * y) / rail), p[1] + y - 0.014 * t * t, p[2]]
    }
    const run = course.map((_, i) => i)
    B.patch(run, [-1, -0.77, 0, 0.782, 1], at, 0x25282b, 60)
    for (const e of sides)
      B.patch(
        run,
        1,
        (i, t) => {
          const v = at(i, e)
          return t ? v : plus(v, 0, -0.091)
        },
        rubber,
      )
  }
  for (const s of sides) {
    const cross = (u, a) => shape(a, s, 0.024 * cos(tau * u), 0.022 * sin(tau * u))
    B.patch(
      fine ? 10 : 5,
      seq(fine ? 32 : 9, 0.049, 0.943),
      cross,
      high ? 0x44464a : 0x908f8d,
      high ? 60 : metal,
      true,
    )
    if (fine) {
      foot(s, 0.108, 0.079)
      foot(s, 0.892, 0.076)
      foot(s, 0.474, 0.045)
      const lip = seq(21, 0.101, 0.914).map((a) => shape(a, s, 0.024, -0.0047))
      bead(B, lip, 0.0046, rubber, 0, 5)
    }
  }
  if (high) {
    for (const a of [0.233, 0.694]) {
      const p = shape(a, 1, 0, 0)
      const bar = (u, v) => {
        const x = v * 1.076 * p[0]
        return [x, p[1] + 0.074 + 0.026 * (1 - v * v) + 0.016 * cos(tau * u), p[2] + 0.052 * sin(tau * u)]
      }
      B.patch(fine ? 12 : 6, seq(fine ? 18 : 7, -1, 1), bar, 0x282e35, 60, true)
      for (const s of sides) {
        const x = s * (p[0] + 0.003)
        B.bar(x, p[1] + 0.038, p[2], 0.079, 0.084, 0.129, 0x292c30, 60)
        if (!fine) continue
        B.oval(x * 1.069, p[1] + 0.074, p[2], 0.013, 0.017, 0.053, rubber, 60, 12, 7)
        const end = seq(6, -1, 1).map((u) => [x * 1.048, p[1] + 0.028, p[2] + 0.045 * u])
        bead(B, end, 0.006, 0x686966, polished)
        B.oval(x * 1.066, p[1] + 0.013, p[2], 0.007, 0.013, 0.013, 0x7b7c77, metal, 10, 4)
      }
    }
  }
}
export function roofRack(d) {
  cap(d)
  if (!d.hatch) rack(d)
  const { B, fine, roof, hatch, high } = d
  if (!fine) return
  // Low fairing with the aerial emerging from its rear face.
  const p = roof(0.159, 0)
  B.oval(...p, 0.044, 0.021, 0.079, rubber, 60, 12, 6)
  if (hatch) {
    const a = plus(p, 0, 0.011, -0.031)
    const b = plus(a, 0, 0.178, -0.217)
    B.rod(a, b, 0.0068, trim, 60, 7, 0.0024)
    B.rod(a, blend(a, b, 0.191), 0.014, rubber, 60, 8, 0.011)
    B.oval(...b, 0.004, 0.005, 0.004, trim, 60, 6, 4)
  } else {
    B.patch(
      11,
      7,
      (u, v) => {
        const a = v * PI
        const scale = Math.pow(Math.max(0.001, sin(PI * u)), 0.36)
        return plus(p, 0.033 * cos(a) * scale, (0.019 + 0.048 * u * u) * sin(a) * scale, 0.104 * (u - 0.5))
      },
      white,
      paint,
    )
  }
}
