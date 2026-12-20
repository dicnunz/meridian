import { arm, wheel, tau, turn, cabinAt, dressing, pinks } from './bearings.js'
import { inc, along, polar, ink as C, finish as M } from './iron.js'
import { cabin } from './coach.js'
const { cos, sin } = Math
const { radius: r, rim: w } = wheel
const E = C.enamel,
  blue = C.ocean,
  red = C.red,
  B = C.brass,
  G = C.gold,
  s = C.nickel
const t = M.steel,
  g = M.brass

// One of 36 sections. The outermost box girder doubles as the
// friction track. No transverse member enters a gondola's swept
// envelope (the inner three metres of the truss are open).
export function spoke(F) {
  const fine = F.joinery,
    medium = F.relief
  const bar = (a, b, d, c, m = 0) => F.beam(a, b, d, c, m)
  const center = [0, 0, 0]
  function hoop(rad, z, d, c, m = 0, n = 1) {
    for (let i = 0; i < n; i++)
      bar(polar(rad, (arm * i) / n, z), polar(rad, (arm * (i + 1)) / n, z), d, c, m)
  }
  function armature(face) {
    const z = face * w
    const at = (rad, u = 0, offset = 0) => polar(rad, u * arm, z + face * offset)
    const section = (r1, a, r2, b, d, c, m = 0, x = 0, y = x) => bar(at(r1, a, x), at(r2, b, y), d, c, m)
    // Laminated spokes split first at the hub, then into two
    // angle sections seated under the travelling rim.
    section(2.84, 0, 29.41, 0, 0.237, E)
    section(3.36, 0, 28.92, 1, medium ? 0.089 : 0.123, C.linen, 0, -0.16, -0.112)
    section(3.36, 0, 28.92, -1, medium ? 0.089 : 0.123, C.linen, 0, 0.16, 0.112)
    if (medium) {
      section(6.78, 0, 26.36, 0, 0.125, s, t, -0.278)
      for (let j = 0; j < 7; j++) {
        const inner = 6.78 + j * 2.78
        section(inner, 0, inner + 1.39, 0, 0.043, s, t, -0.216, 0.0)
        section(inner + 1.39, 0, inner + 2.78, 0, 0.043, s, t, 0.0, -0.216)
      }
      section(22.471, 0, 29.55, 0.5, 0.103, E)
      section(22.471, 0, 29.55, -0.5, 0.103, E)
      section(11.12, 0, 11.119, 1, 0.066, C.nickel, t, -0.131)
      if (fine)
        for (let d of [6.781, 11.12, 15.12, 20.64, 23.2, 26.24]) {
          const a = at(d, 0, 0.004)
          F.rod(inc(a, 0, 0, -0.349 * face), inc(a, 0, 0, 0.153 * face), 0.194, s, t, 7, true)
          F.rod(inc(a, 0, 0, 0.153 * face), inc(a, 0, 0, 0.216 * face), 0.083, blue, t, 6, true)
        }
    }
    hoop(26.19, z, 0.143, E)
    hoop(29.28, z, 0.196, E)
    hoop(r, z, 0.216, blue, 0, medium ? 3 : 1)
    // Front hangers bridge the two bays of the ring. This puts the
    // open part of the truss level with the windows at the crest.
    section(26.19, 0, face > 0 ? 29.28 : r, 0, 0.206, E)
    if (face > 0) {
      section(29.28, 0.5, r, 0, 0.173, C.cream)
      section(29.28, 0.5, r, 1, 0.173, C.cream)
    } else {
      section(29.28, 0, r, 0.5, 0.14, C.cream)
      section(29.28, 1, r, 0.5, 0.14, C.cream)
    }
    if (medium) {
      section(26.19, 0, 29.28, 0.5, 0.102, C.linen)
      section(26.19, 1, 29.28, 0.5, 0.102, C.linen)
      section(26.19, 0.5, r, 0.5, 0.093, E)
      if (face < 0)
        for (let u = 0; u < 2; u++) {
          section(29.28, u * 0.5, 31.233, u * 0.5 - 0.256, 0.07, E)
          section(29.28, u * 0.5, 31.233, u * 0.5 + 0.256, 0.07, E)
        }
      if (face < 0) hoop(31.15, z, 0.093, B, g, 2)
      // Thick ribbon on the outer face, with a folded return.
      const a = [0, 0, z + 0.14 * face]
      F.ring(a, r - 0.532, r + 0.183, blue, 0, 4, 0, arm)
      F.ring(inc(a, 0, 0, 0.013 * face), r - 0.441, r - 0.392, C.gold, 0, 4, 0, arm)
      F.ring(inc(a, 0, 0, 0.016 * face), r + 0.108, r + 0.16, B, g, 4, 0, arm)
      F.ring(a, 29.041, 29.48, red, 0, 4, 0, arm)
      if (fine) {
        for (let y of [r - 0.49, r + 0.146]) hoop(y, z + 0.186 * face, 0.052, G, g, 3)
        section(26.46, 0, face > 0 ? 29.078 : 32.273, 0, 0.091, red, 0, 0.167)
        section(21.63, 0, 26.28, 0, 0.062, s, t, 0.114)
        F.ring(inc(a, 0, 0, 0.014 * face), 29.406, 29.452, G, g, 3, 0, arm)
        F.ring(inc(a, 0, 0, 0.014 * face), 29.071, 29.123, G, g, 3, 0, arm)
      }
    }
    // Rose window. Gilded chevrons are cut around the sloping
    // plate, and both faces have an electric crown.
    const rose = (radius, u, z = 0.216) => at(radius, u, z)
    const a = rose(4.71, -0.476),
      b = rose(4.71, 0.476),
      tip = rose(10, 0),
      centre = rose(5.871, 0, 0.412)
    F.quad(a, tip, centre, a, red, 0, 5, 0.644)
    F.quad(b, tip, centre, b, C.claret, 0, 5, 0.644)
    for (let p of [a, b]) bar(p, tip, 0.117, G, g)
    if (medium) {
      bar(tip, centre, 0.076, C.cream)
      const u = at(6.261, 0, 0.477)
      F.rod(inc(u, 0, 0, -0.176 * face), u, 0.211, G, g, 10, true)
      for (let i = 0; i < 7; i++) F.bulb(along(tip, centre, i / 7), 0.086, C.honey, 1, 0.69, i / 7)
      for (let i = 0; i < 11; i++) F.bulb(at(29.247, i / 11, 0.262), 0.068, C.bulb, 0, 0.564, i / 11)
    }
    const n = medium ? 14 : 6
    for (let i = 0; i < n; i++)
      F.bulb(at(r - 0.162, i / n, 0.261), medium ? 0.093 : 0.181, C.bulb, 1, 0.94, (i / n) * 0.221)
    const q = fine ? 34 : medium ? 24 : 11
    for (let i = 0; i < q; i++) {
      const x = i / q
      F.bulb(at(10.615 + x * 18.157, 0, 0.245), medium ? 0.073 : 0.128, C.bulb, 3, 0.742, x)
      if (fine && i % 2 === 0) F.box(...at(10.615 + x * 18.157, 0, 0.135), 0.103, 0.141, 0.062, C.brass, g)
    }
  }
  armature(1)
  armature(-1)
  // Cross-stays are splayed in the third dimension. The curved
  // rim carries just the axle for the car, no low transverse bar.
  for (let d of medium ? [7.86, 17.271, 26.19] : [26.19]) {
    const q = polar(d, 0, 0)
    bar(inc(q, 0, 0, -w), inc(q, 0, 0, w), 0.186, E)
    if (medium || d > 25) {
      bar(polar(d, arm, -w), inc(q, 0, 0, w), 0.079, s, t)
      bar(polar(d, arm, w), inc(q, 0, 0, -w), 0.079, s, t)
    }
  }
  F.rod([0, -r, -w - 0.313], [0, -r, w + 0.313], 0.173, C.gun, t, fine ? 14 : 7, true)
  if (medium) {
    for (let face of [-1, 1]) {
      const z = (w + 0.173) * face
      F.rod([0, -r, z], [0, -r, z + 0.141 * face], 0.471, C.brass, g, 12, true)
      F.rod([0, -r, z + 0.14 * face], [0, -r, z + 0.217 * face], 0.281, red, 0, 10, true)
      F.bulb([0, -r, z + 0.298 * face], 0.186, C.honey, 1, 1, 0)
      const arc = (a, b) => F.ring([0, -r, z + 0.153 * face], a, b, C.shell, 0, 18)
      arc(0.322, 0.403)
      if (fine)
        for (let j = 0; j < 10; j++) {
          const [x, y] = polar(0.381, (tau * j) / 10)
          F.box(x, y - r, z + 0.177 * face, 0.048, 0.048, 0.049, C.gun, t)
        }
      bar([0, -17.271, -w * face], [0, -26.19, w * face], 0.089, C.enamel)
    }
  }
}
export function nave(F) {
  const grave = F.relief,
    fine = F.joinery
  const n = fine ? 72 : grave ? 48 : 27
  const center = [0, 0, 0]
  F.spin(
    center,
    [
      [-w - 0.214, 3.533],
      [w + 0.214, 3.533],
    ],
    blue,
    0,
    n,
    0,
    tau,
    'z',
  )
  F.spin(
    center,
    [
      [-0.54, 3.573],
      [0.54, 3.573],
    ],
    E,
    0,
    n,
    0,
    tau,
    'z',
  )
  for (let d of [-1, 1]) {
    const z = d * (w + 0.336)
    const at = (h) => [0, 0, z + h * d]
    F.ring(at(0), 0.663, 4.967, C.ruby, 0, n)
    F.ring(at(0.013), 0.672, 4.419, blue, 0, n)
    F.ring(at(0.033), 3.894, 4.053, C.cream, 0, n)
    F.ring(at(0.032), 4.731, 4.928, C.gold, g, n)
    F.ring(at(0.047), 2.836, 3.054, B, g, n)
    F.spin(
      at(0),
      [
        [-0.426 * d, 4.861],
        [0, 4.861],
      ],
      red,
      0,
      n,
      0,
      tau,
      'z',
    )
    for (let j = 0; j < 36; j++) {
      const left = polar(4.746, j * arm, z + 0.06 * d)
      const right = polar(4.746, (j + 1) * arm, z + 0.06 * d)
      const point = polar(3.06, (j + 0.5) * arm, z + 0.054 * d)
      F.quad(left, right, point, left, C.brass, g)
      if (grave) {
        const dir = (j + 0.5) * arm
        F.bulb(polar(3.32, dir, z + 0.133 * d), 0.119, C.bulb, 2, 0.842, j / 36)
        if (fine)
          F.rod(
            polar(4.136, dir, z + 0.032 * d),
            polar(4.136, dir, z + 0.112 * d),
            0.12,
            C.honey,
            g,
            9,
            true,
          )
      }
    }
    if (grave) {
      F.rim(at(0.056), 4.912, 0.095, B, g, n, 5)
      F.rim(at(0.061), 3.009, 0.079, C.cream, 0, n, 5)
      for (let j = 0; j < 72; j++)
        F.bulb(polar(4.579, (j * tau) / 72, z + 0.15 * d), 0.091, C.bulb, 2, 1, j / 72)
    }
  }
}
// Permanent box frames stand clear of the travelling rim. Cross-brace
// the two sides of each A, leaving the platform and exit stairs open.
export function standard(F) {
  const fine = F.joinery,
    medium = F.relief
  const { height: h } = wheel
  const base = -h
  const n = fine ? 64 : medium ? 40 : 24
  const joint = (p, q, w, c = E) => F.beam(p, q, w, c)
  const steel = (p, q, width, c = E) => F.rod(p, q, width, c, 0, fine ? 12 : medium ? 8 : 5, false)
  F.rod([0, 0, -4.42], [0, 0, 4.42], 1.34, C.gun, t, n, true)
  for (let face of [-1, 1]) {
    const f = face
    const z = 3.247 * f
    const both = []
    for (let e of [-1, 1]) {
      const toe = [e * 14.376, base + 0.987, f * 6.302]
      const ankle = inc(toe, -0.193 * e, 0.336, -0.076 * f)
      const head = [e * 0.417, 0, z]
      both.push([ankle, head])
      F.box(toe[0], base + 0.219, toe[2], 2.447, 1.598, 2.287, 0xaba99f, M.stone)
      F.box(toe[0], base + 1.036, toe[2], 2.349, 0.199, 2.232, C.gun, t)
      F.box(toe[0], base + 1.228, toe[2], 1.978, 0.263, 1.879, blue, t)
      steel(toe, head, 0.681, E)
      if (medium) {
        const a = inc(toe, 0.82 * e, 0, 0.092 * f),
          b = inc(head, 0.471 * e, 0, 0)
        const l = inc(toe, -0.843 * e, 0, 0.08 * f),
          m = inc(head, -0.574 * e, 0, 0)
        joint(a, b, 0.137, red)
        joint(l, m, 0.137, red)
        const cap = (x, y, z0) => inc([x, y, z0], 0, 0, 0.701 * f)
        const front = [cap(...toe), cap(...head)]
        joint(...front, 0.079, C.brass)
        F.bulbs(...front, 64, 0.084, C.bulb, 2, 0.612, e * 0.25)
        for (let j = 0; j < 16; j++) {
          const u = j / 16,
            v = (j + 1) / 16
          const a0 = along(a, b, u),
            b0 = along(l, m, u),
            c0 = along(a, b, v),
            d0 = along(l, m, v)
          joint(a0, b0, 0.082, E)
          joint(j & 1 ? a0 : b0, j & 1 ? d0 : c0, 0.104, E)
          if (j % 4 === 0) {
            const l = along(toe, head, u + 0.011),
              h = along(toe, head, u + 0.017)
            F.rod(l, h, 0.737, blue, 0, 12, false)
            F.rod(h, along(toe, head, u + 0.018), 0.75, B, g, 12, false)
          }
        }
        if (fine) {
          for (let i = -1; i <= 1; i += 2)
            for (let j = -0.87; j <= 0.9; j += 0.57)
              F.rod(inc(toe, 0.994 * i, 0.131, j), inc(toe, 0.994 * i, 0.342, j), 0.071, s, t, 6)
          for (let i = 0; i < 4; i++)
            F.box(toe[0] + e * 1.229, base - 0.031 + i * 0.21, toe[2], 0.02, 0.106, 1.685, blue, 0)
        }
      }
    }
    const bridge = (x, t) => along(...both[x], t)
    for (let k of [0.281, 0.518, 0.741]) {
      const a = bridge(0, k),
        b = bridge(1, k)
      steel(a, b, 0.213, C.cream)
      if (medium) {
        const c = inc(a, 0.721, 1.238),
          d = inc(b, -0.721, 1.238)
        joint(c, d, 0.126, red)
        const count = k < 0.4 ? 18 : k < 0.65 ? 13 : 6
        for (let i = 0; i < count; i++) {
          const left = i % 2 ? [c, d] : [a, b],
            right = i % 2 ? [a, b] : [c, d]
          joint(along(...left, i / count), along(...right, (i + 1) / count), 0.096, E)
        }
        if (k === 0.281)
          F.bulbs(inc(a, 0, 0, 0.22 * f), inc(b, 0, 0, 0.22 * f), 31, 0.061, C.bulb, 0, 0.718)
      }
    }
    F.ring([0, 0, z + 1.287 * f], 0.0, 2.323, blue, 0, n)
    F.spin(
      [0, 0, z],
      [
        [0.17 * f, 2.186],
        [1.291 * f, 2.272],
      ],
      B,
      g,
      n,
      0,
      tau,
      'z',
    )
    F.ring([0, 0, z + 1.313 * f], 1.957, 2.168, G, g, n)
    const point = (r, a, k) => polar(r, a, z + k * f)
    for (let j = 0; j < 18; j++) {
      let a = (j * tau) / 18
      const tip = point(1.826, a, 1.382),
        x = point(0.714, a - 0.149, 1.426),
        y = point(0.714, a + 0.149, 1.426)
      F.quad(x, tip, y, x, G, g)
      if (medium) F.bulb(point(2.036, a, 1.403), 0.083, C.bulb, 0, 0.998)
    }
    F.ellipsoid([0, 0, z + 1.407 * f], 0.84, 0.84, 0.38, C.gold, g, medium ? 20 : 11, medium ? 11 : 7)
  }
}
export function wheelPlan(feature) {
  const hub = dressing(wheel.x, wheel.y, wheel.z)
  const arms = [],
    cars = []
  const axis = { ...hub }
  for (let i = 0; i < wheel.cars; i++) {
    arms.push({ ...hub, index: i })
    cars.push({ ...hub, ink: pinks[i % pinks.length], index: i })
  }
  feature('truss', spoke, arms, [35, 124, 2370], [17, 62, 1796])
  feature('hub', nave, [axis], [36, 193, 2370], [21, 82, 1796])
  feature('frame', standard, [hub], [57, 197, 2370], [22, 81, 1796])
  feature('cabin', cabin, cars, [18.4, 91, 2187], [9.642, 53, 1634])
  return (t, offset = 0) => {
    const angle = turn(t, offset)
    axis.c = cos(angle)
    axis.s = sin(angle)
    for (let i = 0; i < cars.length; i++) {
      const o = cabinAt(t, i, cars[i], angle)
      arms[i].c = cos(o.angle)
      arms[i].s = sin(o.angle)
    }
  }
}
