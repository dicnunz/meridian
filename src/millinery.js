// Details for the crowd in the shop windows. The rims are folded
// sections, with a separate front-surface lens on the tinted pairs.
// A clear pair uses the open wire and the edge of the polished glass.
import { setHat } from './valley/people/band.js'
const { PI, cos, sin, pow, sign, abs } = Math
const point = (x, p) => sign(x) * pow(abs(x), p)
const glint = 0xd3ad70
const steel = 0x807c76
const tortoise = 0x442218
const nickel = 0xb29b78
const horn = 0x1c1817
const brass = 0xc5a06b
const shapes = {
  0: [0.0271, 0.0189, 0.813, 0.00218, horn, 0x112023],
  4: [0.0271, 0.0182, 0.812, 0.00159, steel],
  5: [0.0274, 0.021, 0.889, 0.00243, tortoise],
  10: [0.0281, 0.0211, 0.839, 0.00144, nickel, 0x37201c],
  11: [0.0262, 0.0191, 0.963, 0.00127, brass],
  18: [0.0259, 0.0164, 0.746, 0.00194, 0x313738],
  20: [0.0288, 0.0195, 0.688, 0.00258, horn, 0x16342e],
}
function link(B, a, b, n) {
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n
    B.index.push(a + i, a + j, b + i, b + i, a + j, b + j)
  }
}
export function eyewear(B, id, s) {
  const band = shapes[id]
  if (!band) return
  const [w, h, e, t, dye, glass] = band
  const close = B.level === 2,
    n = close ? 44 : 16
  const x = 0.03213 * s,
    y = 0.124,
    tilt = 0.19
  const span = w + abs(t)
  const temple = [x + s * span * 0.981, 0.128, 0.1125 - span * 0.185]
  const metal = t < 0.002
  B.rest(x, y, 0.1125, 0.038, s * tilt)
  const ring = (rx, ry, z, color, kind, light = 1) => {
    const base = B.nodes.length
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * PI
      const u = point(cos(a), e),
        v = point(sin(a), e)
      // A little lift on the outer corners of the acetate.
      const swept = metal ? 0 : 0.071 * v
      const lens = kind === 5.22
      const offset = 0.84 + 0.16 * (v + 1)
      B.vertex(
        u * (w * rx + (lens ? 0 : t * ry * offset)) * (1 + swept),
        v * (h * rx + (lens ? 0 : t * ry * offset)) + s * u * rx * 0.00122,
        z,
        color,
        kind,
        light,
      )
    }
    return base
  }
  if (glass) {
    let edge = ring(0.983, 0, 0, glass, 5.22, 0.81)
    const bands = close ? 6 : 1
    for (let i = 1; i <= bands; i++) {
      const r = 0.983 * (1 - i / bands)
      const core = ring(Math.max(0.001, r), 0, 0.00361 * (1 - r * r), glass, 5.22)
      link(B, edge, core, n)
      edge = core
    }
  }
  let last
  const rings = close ? 8 : 2
  for (let j = 0; j <= rings; j++) {
    const a = ((close ? 2 : 1) * PI * j) / rings
    const p = ring(1, cos(a), sin(a) * t * 0.939, dye, metal ? 5.36 : 5.108, 0.813 + 0.182 * sin(a))
    if (j) link(B, last, p, n)
    last = p
  }
  // Thin glass catches a line of light at the lower edge.
  if (close && !glass) {
    const a = ring(1, -1.03, 0, 0x55463e, 5.318),
      b = ring(1, -1.18, -0.00027, 0x9c9084, 5.318)
    link(B, a, b, n)
  }
  B.rest()
  const bridge = metal ? 0.0011 : 0.0018
  const join = [s * (0.03213 - w * 0.96), 0.129, 0.1169]
  if (close) {
    const kink = [s * 0.0033, 0.1324, 0.1185]
    B.beam([0, 0.1329, 0.1188], kink, bridge, bridge * 0.78, dye, 5.36)
    B.beam(kink, join, bridge, bridge * 0.78, dye, 5.36)
    B.ellipse(join[0], 0.129, 0.1169, 0.0016, 0.0017, 0.0014, dye, 5.36, 6, 4)
    B.beam([s * 0.0091, 0.12, 0.111], join, 0.00077, 0.0008, metal ? dye : steel, 5.36)
    B.ellipse(s * 0.0097, 0.119, 0.111, 0.0018, 0.0039, 0.0026, 0x9b8470, 5.318, 8, 5)
    const hinge = [s * 0.0677, 0.1298, 0.098]
    B.beam(temple, hinge, t * 1.34, t, dye, 5.108)
    for (let j of [-1, 1])
      B.ellipse(
        hinge[0],
        hinge[1] + j * 0.0019,
        hinge[2] + 0.0014,
        0.00121,
        0.0007,
        0.00118,
        metal ? steel : glint,
        5.36,
        6,
        3,
      )
    B.beam(hinge, [s * 0.0805, 0.131, 0.013], t * 1.18, t * 0.81, dye, metal ? 5.36 : 5.108)
    B.beam([s * 0.0805, 0.131, 0.013], [s * 0.081, 0.13, -0.014], t * 0.91, t * 0.819, dye, 5.108)
    B.beam([s * 0.081, 0.13, -0.014], [s * 0.081, 0.109, -0.028], t * 1.07, t, dye, 5.108)
  } else {
    B.beam([0, 0.131, 0.1181], join, 0.0018, 0.0018, dye, 5.36, 4)
    B.beam(temple, [s * 0.08, 0.13, -0.01], t * 1.14, t, dye, 5.108, 4)
  }
}

const charcoal = 0x332f2b,
  red = 0x883733,
  blue = 0x254b60,
  linen = 0xc6ac84,
  sage = 0x626954,
  wheat = 0xd8bb85
const palette = { 3: red, 8: 0x745443, 13: sage, 18: blue, 23: wheat }
function stud(B, p, r, color = brass) {
  B.ellipse(...p, r, r * 0.621, r, color, 5.36, 9, 5)
}
// A stitched panel cap, tweed, cotton drill, a watch cap and straw.
// Height here is measured from the joint at the base of the skull.
export function streetHat(B, id) {
  const first = B.nodes.length
  assemble(B, id)
  setHat(B, id, first, B.level === 2 ? 48 : B.level ? 16 : 10)
}
function assemble(B, id) {
  const close = B.level === 2,
    mid = B.level === 1
  const color = palette[id]
  const n = close ? 48 : mid ? 16 : 10
  const panels = (x, y, z, a, j) => {
    const stitch = 1 - 0.0076 * pow(0.5 + 0.5 * cos(a * 6), 12)
    return [x * stitch, y, z * stitch]
  }
  // Preserve the cloth broadside and the same top, rim and tilt
  // when a head occupies only a few pixels on screen.
  const sewHat = (keep, rows, tone, mat, rings, deform) => {
    if (B.level) B.shell(rows, tone, mat, rings, deform)
    else
      B.shell(
        keep.map((j) => rows[j]),
        tone,
        mat,
        rings,
        deform ? (x, y, z, a, j, u, v) => deform(x, y, z, a, keep[j], u, v) : undefined,
      )
  }
  if (id === 18) {
    // Wool folded back on itself, with a canvas label above one eye.
    sewHat(
      [0, 1, 3, 5, 7, 9],
      [
        [0.159, 0.089, 0.116, -0.006, 0, 0.697],
        [0.166, 0.098, 0.13, -0.006, 0, 0.798],
        [0.2, 0.101, 0.131, -0.006, 0, 0.863],
        [0.211, 0.099, 0.129, -0.008, 0, 0.913],
        [0.237, 0.092, 0.118, -0.013, 0, 1.031],
        [0.255, 0.079, 0.103, -0.019, 0, 1.026],
        [0.266, 0.065, 0.084, -0.022],
        [0.28, 0.042, 0.054, -0.028],
        [0.282, 0.022, 0.03, -0.035, 0, 0.846],
        [0.279, 0.001, 0.001, -0.036, 0, 0.625],
      ],
      color,
      4.302,
      n,
      panels,
    )
    sewHat(
      [0, 4, 5],
      [
        [0.16, 0.097, 0.127, -0.007, 0, 0.707],
        [0.163, 0.103, 0.134, -0.007, 0, 0.934],
        [0.182, 0.104, 0.135, -0.007],
        [0.202, 0.104, 0.134, -0.007],
        [0.205, 0.102, 0.133, -0.007, 0, 1.14],
        [0.207, 0.098, 0.127, -0.007, 0, 0.64],
      ],
      color,
      4.312,
      n,
    )
    if (close) {
      B.rest(0.049, 0.182, 0.1127, 0.017, 0.613, -0.024)
      B.box(0, 0, 0, 0.032, 0.022, 0.0028, linen, 4)
      B.box(0, 0, 0.0016, 0.026, 0.016, 0.00056, 0xd2be9e, 4)
      for (let j = -2; j <= 2; j++)
        B.box(0.004 * j, 0.0008, 0.002, 0.0022, (3 - Math.abs(j)) * 0.0029, 0.00043, 0x4d3530, 4)
      B.rest()
    }
    return
  }
  if (id === 23 || id === 13) {
    const summer = id === 23
    const fabric = summer ? 4.274 : 4.119
    sewHat(
      [0, 2, 4, 5, 7],
      [
        [0.16, 0.105, 0.134, -0.005, 0, 0.728],
        [0.182, 0.101, 0.133, -0.005, 0, 0.862],
        [0.215, 0.096, 0.13, -0.006, 0, 0.883],
        [0.244, 0.091, 0.118, -0.008],
        [0.255, 0.085, 0.111, -0.008, 0, 1.08],
        [0.262, 0.067, 0.089, -0.008, 0, 1.05],
        [0.265, 0.019, 0.031, -0.006, 0, 0.945],
        [0.266, 0.001, 0.001, -0.006, 0, 0.93],
      ],
      color,
      fabric,
      n,
    )
    const ribbon = summer ? charcoal : 0x7d7956
    sewHat(
      [1, 2],
      [
        [0.168, 0.103, 0.135, -0.005, 0, 0.783],
        [0.172, 0.105, 0.138, -0.005],
        [0.2, 0.101, 0.135, -0.005, 0, 0.939],
        [0.201, 0.098, 0.132, -0.005, 0, 0.813],
      ],
      ribbon,
      4.364,
      n,
    )
    const width = summer ? 0.18 : 0.142
    sewHat(
      [0, 3, 4, 7],
      [
        [0.168, 0.092, 0.123, -0.005, 0, 0.611],
        [0.161, 0.128, 0.16, -0.005, 0, 0.763],
        [summer ? 0.154 : 0.141, width - 0.008, width + 0.024, -0.005, 0, 0.833],
        [summer ? 0.156 : 0.143, width, width + 0.031, -0.005, 0, 0.983],
        [summer ? 0.159 : 0.146, width - 0.001, width + 0.031, -0.005, 0, 1.223],
        [summer ? 0.162 : 0.15, width - 0.008, width + 0.022, -0.005, 0, 1.074],
        [0.17, 0.117, 0.146, -0.005],
        [0.175, 0.101, 0.131, -0.005, 0, 0.887],
      ],
      color,
      fabric,
      n,
      (x, y, z, a, j) => {
        const stretch = j === 0 || j > 5 ? 0.002 : 1
        const dip = sin(2 * a + 0.974) * 0.0067 + cos(a * 3) * 0.0032
        return [x, y + stretch * dip * (summer ? 1.3 : 0.69), z]
      },
    )
    if (close && summer) {
      for (let s of [-1, 1]) {
        B.rest(-0.1, 0.188, 0.023 + s * 0.019, 0.221 * s, 0.093, 0.15)
        B.ellipse(0, 0, 0, 0.007, 0.012, 0.022, charcoal, 4.364, 18, 6)
      }
      B.rest()
      B.ellipse(-0.104, 0.187, 0.023, 0.01, 0.011, 0.011, charcoal, 4.364, 12, 6)
      stud(B, [-0.11, 0.188, 0.022], 0.0044)
    }
    if (close && !summer)
      for (let s of [-1, 1]) {
        for (let j of [-1, 1]) {
          const z = 0.041 * j - 0.004
          stud(B, [s * 0.0906, 0.22, z], 0.00401, 0x856944)
          stud(B, [s * 0.0929, 0.22, z], 0.0024, 0x261811)
        }
      }
    return
  }
  const flat = id === 8
  const style = flat ? 4.206 : 4.09
  if (flat) {
    sewHat(
      [0, 2, 4, 6, 7, 9],
      [
        [0.16, 0.094, 0.126, -0.006, 0, 0.567],
        [0.177, 0.101, 0.132, -0.006, 0, 0.847],
        [0.18, 0.098, 0.135, 0.006, 0, 0.698],
        [0.18, 0.104, 0.151, 0.018, 0, 0.824],
        [0.191, 0.109, 0.158, 0.018, 0, 0.947],
        [0.212, 0.109, 0.147, 0.009],
        [0.24, 0.094, 0.128, -0.014],
        [0.263, 0.068, 0.081, -0.024],
        [0.268, 0.044, 0.062, -0.024],
        [0.273, 0.001, 0.001, -0.031, 0, 0.851],
      ],
      color,
      style,
      n,
      panels,
    )
  } else {
    sewHat(
      [0, 2, 3, 4, 5, 7],
      [
        [0.158, 0.094, 0.125, -0.005, 0, 0.683],
        [0.162, 0.098, 0.131, -0.005, 0, 1.04],
        [0.171, 0.098, 0.132, -0.004, 0, 0.958],
        [0.213, 0.096, 0.125, -0.006],
        [0.245, 0.086, 0.114, -0.006],
        [0.262, 0.066, 0.086, -0.005],
        [0.272, 0.036, 0.058, -0.005],
        [0.274, 0.0003, 0.0003, -0.005, 0, 0.822],
      ],
      color,
      style,
      n,
      panels,
    )
    if (close) {
      stud(B, [0, 0.275, -0.006], 0.0089, charcoal)
      // Three ivory pennants, embroidered onto the centre panel.
      for (let j = -1; j <= 1; j++) {
        const u = 0.009 * j
        B.rest(u, 0.202 - 0.004 * abs(j), 0.123 - 0.00017 * abs(j), 0.156, 0.091 * j, -0.14)
        B.box(0, 0, 0, 0.005, 0.022 - abs(j) * 0.006, 0.0018, 0xf8dbaf, 4)
      }
      B.rest()
    }
  }
  const height = flat ? 0.174 : 0.164
  sewHat(
    [0, 1, 2, 4],
    [
      ...(close
        ? [
            [height - 0.009, 0.001, 0.001, 0.106, 0, 0.387],
            [height - 0.008, 0.062, 0.041, 0.106, 0, 0.424],
          ]
        : []),
      [height - 0.007, 0.086, 0.064, 0.106, 0, 0.518],
      [height - 0.004, 0.096, 0.087, 0.106, 0, 0.846],
      [height + 0.002, 0.096, 0.087, 0.106],
      [height + 0.005, 0.089, 0.081, 0.106, 0, 1.108],
      [height + 0.006, 0.001, 0.001, 0.106],
    ],
    color,
    flat ? style : 4.138,
    n,
    (x, y, z, a, j) => [x, y - 0.014 * (x / 0.095) ** 2 - (0.0046 * (z - 0.107)) / 0.087, z],
  )
  if (close && flat) stud(B, [0, 0.18, 0.176], 0.0043, 0x6b5232)
}
