// Coachbuilder's coordinates. Metres, wheels standing on y=0,
// positive z at the windscreen. UVs on rotating parts carry the two
// coordinates of the axle centre, even on a three-axle chassis.
import { Panels } from '../vehicles.js'
import { lengths, widths, roofs } from './roster.js'
import { mix } from '../land.js'
import { Figure } from '../figure.js'
import { portrait } from '../face.js'

const { cos, sin, min, PI } = Math
const circle = 2 * PI
export const tyre = 0x202124,
  obsidian = 0x0e1418,
  aluminium = 0xb2b6b3,
  ivory = 0xe8e1c8,
  white = 0xffffff
export const paint = 50,
  pane = 51,
  stop = 52,
  steel = 53,
  bow = 54,
  plate = 56,
  turn = 57,
  alum = 59,
  satin = 60,
  tyres = 61,
  bulb = 62,
  foil = 63,
  label = 64
export const sides = [-1, 1]
export const axles = [
  [3.64, -2.663, -4.02],
  [2.876, -2.071, -3.271],
  [3.167, -2.134, -3.382],
  [2.21, -2.144],
]
export const radii = [0.494, 0.486, 0.506, 0.411]
export function start(type, tier) {
  const n = type - 8
  return {
    type,
    tier,
    B: new Panels(),
    G: tier === 2 ? new Panels() : null,
    high: tier === 2,
    mid: tier > 0,
    profile: tier === 2 ? 6 : tier ? 3 : 1,
    len: lengths[type] * 0.5,
    width: widths[type] * 0.5,
    height: roofs[type],
    axles: axles[n],
    radius: radii[n],
  }
}
export function finish(p) {
  return { body: p.B.build(), windows: p.G?.build() || null, tyre: p.radius, radius: p.len + 2 }
}
// Cross-sections of the lower sill, dark gasket, glazing and roof
// need the exact same seams to catch a single continuous reflection.
export function wrapPanel(B, rows, n, colour, code = 0, caps = true) {
  const steps = 4 * (n + 1)
  function point(i, j) {
    const [y, w, f, b, r] = rows[j]
    const corner = Math.floor(i / (n + 1)) % 4
    const an = PI * 0.5 * (corner + (i % (n + 1)) / n)
    return [
      (corner < 2 ? w - r : r - w) + r * sin(an),
      y,
      (corner === 0 || corner === 3 ? f - r : b + r) + r * cos(an),
    ]
  }
  B.patch(
    Array.from({ length: steps + 1 }, (_, i) => i),
    rows.map((_, i) => i),
    point,
    colour,
    code,
    true,
  )
  if (caps) {
    for (let j of [0, rows.length - 1]) {
      const k = B.positions.length / 3,
        row = rows[j]
      B.positions.push(0, row[0], (row[2] + row[3]) * 0.5)
      B.tints.push(((colour >> 16) & 255) / 255, ((colour >> 8) & 255) / 255, (colour & 255) / 255, code)
      B.uv.push(0.5, 0.5)
      for (let i = 0; i < steps; i++) {
        B.positions.push(...point(i, j))
        B.tints.push(B.tints[4 * k], B.tints[4 * k + 1], B.tints[4 * k + 2], code)
        B.uv.push(0, 0)
        B.index.push(k, k + 1 + i, k + 1 + ((i + 1) % steps))
      }
    }
  }
}
export function mould(p, y, h, w, f, b, r, colour, code = 0, chamfer = 0.027, caps = true) {
  const k = min(chamfer, h * 0.28, r * 0.5)
  const rows = [
    [y, w - k, f - k, b + k, r - k],
    [y + k, w, f, b, r],
    [y + h - k, w, f, b, r],
    [y + h, w - k, f - k, b + k, r - k],
  ]
  if (!p.mid)
    wrapPanel(
      p.B,
      [
        [y, w, f, b, r],
        [y + h, w, f, b, r],
      ],
      1,
      colour,
      code,
    )
  else wrapPanel(p.B, rows, p.profile, colour, code, caps)
}
export function sideRect(B, x, y, z, w, h, colour, code = 0) {
  // Viewed from both sides, +z is left on the driver's side.
  const u = x < 0 ? 1 : -1
  const a = z - u * w * 0.5,
    b = z + u * w * 0.5,
    k = y - h * 0.5,
    l = y + h * 0.5
  B.quad([x, k, a], [x, k, b], [x, l, b], [x, l, a], colour, code)
}
export function endRect(B, x, y, z, w, h, colour, code = 0) {
  const u = z > 0 ? 1 : -1
  const a = x - u * w * 0.5,
    b = x + u * w * 0.5,
    k = y - h * 0.5,
    l = y + h * 0.5
  B.quad([a, k, z], [b, k, z], [b, l, z], [a, l, z], colour, code)
}

function chassisWheel(p, s, z, double) {
  const { B, high, mid, radius: r, width: w } = p
  const start = B.positions.length / 3
  const y = r
  const cap = w - 0.057
  const n = high ? 35 : mid ? 15 : 8
  const centre = (t, f, depth) => [s * (cap - depth), y + f * r * cos(t), z + f * r * sin(t)]
  function ring(shape, colour, segments = n) {
    B.patch(
      segments,
      shape.map((_, k) => k),
      (u, k) => centre(u * circle, ...shape[k]),
      colour,
      tyres,
      true,
    )
  }
  if (!mid) {
    ring(
      [
        [0.01, 0.173],
        [1, 0.153],
        [1, 0.014],
        [0.63, 0.01],
      ],
      tyre,
    )
    ring(
      [
        [0.63, 0.01],
        [0.005, 0.01],
      ],
      aluminium,
    )
  } else {
    ring(
      high
        ? [
            [0.614, 0.307],
            [0.868, 0.317],
            [0.955, 0.284],
            [1, 0.232],
            [1, 0.069],
            [0.965, 0.029],
            [0.883, 0.004],
            [0.761, -0.004],
            [0.664, 0.009],
            [0.652, 0.045],
          ]
        : [
            [0.632, 0.301],
            [0.997, 0.25],
            [1, 0.042],
            [0.927, 0.008],
            [0.654, 0.009],
          ],
      tyre,
    )
    ring(
      [
        [0.664, 0.032],
        [0.65, -0.015],
        [0.611, -0.021],
        [0.563, 0.009],
        [0.512, 0.066],
        [0.25, 0.071],
        [0.237, -0.009],
        [0.006, -0.009],
      ],
      aluminium,
    )
    if (high) {
      ring(
        [
          [0.943, 0.016],
          [0.918, 0.01],
        ],
        0x444342,
      )
      ring(
        [
          [0.733, 0.001],
          [0.719, 0.002],
        ],
        0x505153,
      )
      ring(
        [
          [0.583, 0.027],
          [0.524, 0.079],
        ],
        0x3e4243,
      )
      ring(
        [
          [0.243, 0.069],
          [0.22, -0.021],
          [0.182, -0.042],
          [0.012, -0.043],
        ],
        0xc9c8bd,
      )
      for (let j = 0; j < 10; j++) {
        const t = (circle * j) / 10
        const [, by, bz] = centre(t, 0.443, 0)
        B.oval((cap - 0.053) * s, by, bz, 0.011, 0.034, 0.031, obsidian, tyres, 8, 3)
        const [, cy, cz] = centre(t + 0.077, 0.288, 0)
        B.rod([(cap - 0.058) * s, cy, cz], [(cap - 0.014) * s, cy, cz], 0.017, 0x626569, tyres, 6)
        B.oval((cap - 0.011) * s, cy, cz, 0.009, 0.015, 0.015, 0xd2cfc8, tyres, 6, 3)
      }
      for (let j = 0; j < 3; j++) {
        const d = 0.092 + j * 0.051
        ring(
          [
            [1.001, d],
            [1.001, d + 0.013],
          ],
          0x0a0b0b,
        )
      }
      if (double)
        ring(
          [
            [0.48, 0.632],
            [0.99, 0.581],
            [0.99, 0.397],
            [0.799, 0.354],
          ],
          tyre,
          21,
        )
    }
  }
  for (let j = start; j < B.positions.length / 3; j++) {
    B.uv[2 * j] = r
    B.uv[2 * j + 1] = z
  }
}
export function runningGear(p) {
  const { B, width: w, len: l, high, mid, axles, radius: r, type } = p
  const gap = r + 0.107
  B.bar(0, 0.716, 0, w * 1.119, 0.497, l * 1.74, obsidian)
  if (mid) {
    B.bar(0, 0.401, axles[0] - 1.59, w * 0.743, 0.352, 1.163, 0x363b3c)
    for (let s of sides) {
      B.bar(s * 0.423, 0.666, 0, 0.187, 0.346, l * 1.81, 0x303334)
      B.bar(s * 0.647, 0.59, -0.03, 0.329, 0.337, 1.422, 0x42474b)
    }
  }
  for (let [i, z] of axles.entries()) {
    if (mid) B.rod([-0.964, r, z], [0.964, r, z], 0.102, 0x232425, 0, 7)
    for (let s of sides) {
      chassisWheel(p, s, z, i === 1)
      if (mid) {
        const cover = type === 8 || type === 11 || i === 0
        const a = cover ? paint : 0,
          c = cover ? white : tyre
        B.patch(
          high ? 16 : 8,
          1,
          (t, h) => {
            const q = (t - 0.5) * 3.68
            return [s * (w - 0.374 + h * 0.376), r + gap * cos(q), z + gap * sin(q)]
          },
          0x292b2b,
        )
        B.patch(
          high ? 18 : 8,
          1,
          (t, h) => {
            const q = (t - 0.5) * 3.6,
              g = gap + 0.067 * h
            return [s * (w + 0.006), r + g * cos(q), z + g * sin(q)]
          },
          c,
          a,
        )
        if (high) {
          B.patch(
            20,
            1,
            (t, h) => {
              const q = (t - 0.5) * 3.69,
                g = gap + 0.016 * h
              return [s * (w + 0.011), r + g * cos(q), z + g * sin(q)]
            },
            0x22292d,
          )
          B.bar((w - 0.131) * s, 0.282, z - gap, 0.339, 0.315, 0.044, tyre)
          if (i === axles.length - 1)
            sideRect(B, (w + 0.012) * s, 0.38, z - gap - 0.21, 0.186, 0.08, 0xc84522, foil)
        }
      }
    }
  }
  // Fill the band below the skirt one bay at a time. Never put a
  // flat, painted rectangle across the outer face of a wheel.
  const sections = [l - 0.095]
  for (let z of axles) sections.push(z + gap, z - gap)
  sections.push(-l + 0.095)
  for (let i = 0; i < sections.length; i += 2) {
    const a = sections[i],
      b = sections[i + 1]
    if (a <= b) continue
    if (type === 8 || type === 11 || i === 0) {
      const depth = a - b,
        at = 0.5 * (a + b)
      B.bar(0, 0.814, at, w * 1.971, 0.721, depth, white, paint)
      if (mid) B.bar(0, 0.437, at, w * 1.975, 0.082, depth, 0x2c3032)
    } else if (mid && a - b > 0.71) {
      for (let s of sides) {
        const x = s * (w - 0.206)
        if (i === 2) {
          B.bar(x, 0.671, 0.5 * (a + b), 0.318, 0.52, (a - b) * 0.93, 0x787c7e, alum)
          B.bar(x, 0.75, b + 0.44, 0.411, 0.315, 0.631, 0x27292a)
        }
        for (let h of [0.541, 0.821]) {
          B.bar(s * (w - 0.083), h, 0.5 * (a + b), 0.118, 0.103, (a - b) * 0.976, aluminium, alum)
          if (high) sideRect(B, s * (w - 0.019), h, a - 0.183, 0.189, 0.081, 0xcf6422, foil)
        }
      }
    }
  }
}

export function numberPlate(p, x, y, z) {
  const { B, high } = p
  B.bar(x, y, z, 0.637, 0.18, 0.051, 0x21252a)
  const side = Math.sign(z)
  endRect(B, x, y, z + side * 0.027, 0.594, 0.146, white, plate)
  if (high) {
    B.bar(x, y + 0.1, z + 0.016 * side, 0.525, 0.038, 0.096, 0x252b2c)
    B.bar(x, y + 0.078, z + 0.044 * side, 0.389, 0.016, 0.046, ivory, bulb)
  }
}
export function lamps(p, front = true) {
  const { B, len: l, width: w, mid, high, type } = p
  const s = front ? 1 : -1
  const u = type === 11 ? 0.781 : 0.824
  const dz = l - 0.029
  if (mid) {
    const h = front ? 0.562 : 0.494
    B.bar(0, h, (l - 0.124) * s, 2 * w - 0.086, 0.221, 0.194, 0x272b30)
    B.bar(0, h - 0.108, (l - 0.141) * s, 2 * w - 0.185, 0.042, 0.21, 0x8b8a83, alum)
    numberPlate(p, 0, h + 0.038, (l - 0.026) * s)
  }
  for (let a of sides) {
    const x = (w - 0.261) * a
    B.bar(x, u, (l - 0.062) * s, 0.431, 0.207, 0.124, obsidian)
    B.bar(x, u, dz * s, 0.353, 0.134, 0.094, front ? 0xd2dfdd : 0xa3140c, front ? bow : stop)
    if (!mid) continue
    B.bar(x + a * 0.176, u, dz * s, 0.084, 0.142, 0.113, 0xdb5a14, turn)
    if (high) {
      for (let off of [-0.079, 0.034]) {
        B.oval(
          x + a * off,
          u,
          (l + 0.022) * s,
          0.053,
          0.051,
          0.023,
          front ? 0xf8faee : 0xea3219,
          front ? bow : stop,
          13,
          6,
        )
      }
      B.bar(x, u + 0.098, (l - 0.001) * s, 0.419, 0.021, 0.047, 0xc4c9c2, steel)
      B.bar(x, u - 0.115, (l - 0.028) * s, 0.419, 0.036, 0.093, 0x373637)
      if (front) {
        B.oval(x, 0.537, (l - 0.009) * s, 0.079, 0.042, 0.026, 0xe0d8bb, bulb)
      } else {
        B.bar(x, u + 0.193, (l - 0.011) * s, 0.307, 0.047, 0.031, 0xfbdebe, foil)
        B.bar(x, u + 0.193, (l + 0.008) * s, 0.17, 0.049, 0.011, 0xc52419, foil)
      }
    }
  }
}
export function outsideMirrors(p, front, y) {
  if (!p.mid) return
  const { B, width: w, type } = p
  for (let s of sides) {
    const m = s * (w + (type === 8 ? 0.203 : 0.169))
    const wiper = s * (w - 0.034)
    B.rod([wiper, y + 0.157, front - 0.38], [m, y + 0.275, front - 0.102], 0.042, obsidian, 0, 6)
    B.rod([m, y + 0.282, front - 0.104], [m, y - 0.205, front - 0.059], 0.041, tyre, 0, 6)
    B.rod([m, y - 0.205, front - 0.059], [wiper, y - 0.296, front - 0.411], 0.03, tyre, 0, 6)
    if (p.high) {
      B.oval(m, y, front - 0.161, 0.117, 0.266, 0.077, 0x23262a, 0, 16, 8)
      B.bar(m, y + 0.065, front - 0.219, 0.168, 0.254, 0.036, 0x353636)
      B.bar(m, y + 0.066, front - 0.241, 0.149, 0.231, 0.018, 0x9aafbd, steel)
      B.bar(m, y - 0.118, front - 0.221, 0.155, 0.101, 0.024, 0x768593, steel)
      B.bar(m, y - 0.043, front - 0.099, 0.193, 0.031, 0.031, 0xc56322, turn)
    } else B.bar(m, y, front - 0.151, 0.183, 0.446, 0.131, 0x202326)
  }
}
export function faceAt(B, id, x, y, z, skin, hair, hat, build, yaw = 0, down = 0, level = 1) {
  const face = new Figure(level)
  portrait(face, id, skin, hair, hat, build)
  const start = B.positions.length / 3
  const c = cos(yaw),
    s = sin(yaw),
    h = cos(down),
    t = sin(down)
  for (let j = 0; j < face.pos.length / 3; j++) {
    const u = face.pos[3 * j],
      v = face.pos[3 * j + 1] - 0.11,
      w = face.pos[3 * j + 2]
    const f = t * v + h * w
    B.positions.push(x + c * u + s * f, y + h * v - t * w, z + c * f - s * u)
    B.tints.push(face.tint[4 * j], face.tint[4 * j + 1], face.tint[4 * j + 2], 58)
    B.uv.push(0, 0)
  }
  for (let k of face.index) B.index.push(start + k)
}
export function driver(p, x, y, z) {
  const { B, high, type } = p
  if (!high) return
  // y is the seated eye line. A linked head, shoulders and forearms
  // keep the driver's hands on the wheel on either side of the screen.
  const skin = [0x9f6148, 0xc18e73, 0x724535, 0xc98864][type - 8]
  const jacket = [0x173745, 0x49382b, 0x44534d, 0x2d3b4b][type - 8]
  faceAt(B, 37 + type, x, y, z, skin, 0x27211e, type % 2 ? 0x394847 : null, type === 8)
  B.oval(x, y - 0.358, z - 0.058, 0.246, 0.273, 0.144, jacket, 58, 13, 7)
  B.rod([x, y - 0.228, z - 0.027], [x, y - 0.064, z], 0.062, skin, 58, 9)
  B.bar(x, y - 0.313, z - 0.221, 0.426, 0.571, 0.102, 0x33312f)
  B.oval(x, y - 0.039, z - 0.174, 0.146, 0.125, 0.056, 0x1e2020)
  for (let s of sides) {
    const elbow = [x + s * 0.234, y - 0.463, z + 0.084]
    const hand = [x + s * 0.187, y - 0.31, z + 0.352]
    B.rod([x + s * 0.141, y - 0.242, z - 0.058], elbow, 0.083, jacket, 58, 8, 0.064)
    B.rod(elbow, hand, 0.063, jacket, 58, 8, 0.05)
    B.oval(...hand, 0.061, 0.062, 0.071, skin, 58, 9, 5)
  }
  B.patch(
    17,
    6,
    (u, v) => {
      const r = 0.203 + sin(v * circle) * 0.019
      return [
        x + r * cos(u * circle),
        y - 0.352 + r * sin(u * circle) * 0.863,
        z + 0.351 + 0.016 * cos(v * circle) + r * 0.507 * sin(u * circle),
      ]
    },
    tyre,
    0,
    true,
  )
  B.rod([x, y - 0.366, z + 0.354], [x, y - 0.592, z + 0.531], 0.061, obsidian)
}
export function sideLights(p, h, from, to) {
  const { B, width: w } = p
  if (!p.mid) return
  const n = Math.round((from - to) / 1.987)
  for (let s of sides)
    for (let i = 0; i <= n; i++) {
      const z = mix(from, to, i / n)
      if (p.high) B.bar(s * w, h, z, 0.056, 0.099, 0.149, obsidian)
      B.bar(
        s * (w + 0.019),
        h,
        z,
        0.047,
        0.068,
        0.119,
        i === n ? 0xb82515 : 0xd6822c,
        i === n ? stop : turn,
      )
    }
}
export function wipers(p, x, y, z) {
  if (!p.high) return
  const { B } = p
  for (let s of sides) {
    const base = s * x
    B.rod([base, y, z], [base - 0.364, y + 0.096, z + 0.049], 0.014, tyre, 0, 6)
    B.rod([base - 0.736, y + 0.141, z + 0.032], [base + 0.14, y + 0.082, z + 0.048], 0.019, obsidian, 0, 7)
  }
}
