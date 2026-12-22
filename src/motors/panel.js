// Front door assemblies are built in the same coordinate system as the
// exterior and its fitted cockpit. The seals move with the leaf, while
// the striker, upper hinge pin and scuff plate stay on the car.
import { Panels } from '../vehicles.js'
import { section } from './jamb.js'
import { divide } from './shear.js'
import { pack, panelLight } from './compact.js'
import {
  rubber,
  soot,
  paint,
  metal,
  trim,
  polished,
  mix,
  seq,
  bead,
  tau,
  sin,
  cos,
  sides,
  clamp,
} from './form.js'
const { min, max, abs, sqrt } = Math
const cloth = 144
const hides = [0x453936, 0x34383a, 0x54382a, 0x343f46, 0x4d433a, 0x5d3022, 0x5d5043, 0x473e3d]
const braid = [0xc19f84, 0x978873, 0xd6ab80, 0x92a0a7, 0xbc9b74, 0xc07948, 0xd9b585, 0xb46d58]

function rim(f) {
  const { lower, cap, knee, rearY, frontY, width, roof } = f
  const outline = []
  function high(fn) {
    let y = cap
    for (let j = 0; j < 8; j++) y = roof(fn(y))
    return y
  }
  const a = high(frontY),
    b = high(rearY)
  function pin(y, z, up, along) {
    const u = clamp((y - knee) / 0.021 + 0.5)
    const out = mix(width(min(y, knee), z), width(max(y, knee + 0.00001), z), u)
    outline.push({ y, z, out, up, along })
  }
  for (const z of seq(8, rearY(lower), frontY(lower))) pin(lower, z, 1, 0)
  for (const y of seq(21, lower, knee).concat(seq(18, knee, a).slice(1))) pin(y, frontY(y), 0, -1)
  for (const z of seq(13, frontY(a), rearY(b))) pin(roof(z), z, -1, 0)
  for (const y of seq(17, b, knee).concat(seq(23, knee, lower).slice(1))) pin(y, rearY(y), 0, 1)
  outline.push(outline[0])
  return outline
}
function seal(frame, B, s, edge, f) {
  const { knee, lower, frontY, rearY, d, cut } = f
  const side = d.w - 0.188
  const pos = ({ y, z, out, up, along }, [dx, move]) => [s * (out - dx), y + move * up, z + move * along]
  // Folded return on the pressing and bulb weather seals on both faces.
  B.patch(
    edge,
    [
      [0.009, 0.001],
      [0.019, 0.005],
      [0.045, 0.006],
      [0.052, 0.011],
    ],
    pos,
    0xdddddd,
    paint,
  )
  frame.patch(
    edge,
    [
      [0.007, -0.001],
      [0.021, -0.006],
      [0.057, -0.008],
      [0.083, -0.014],
    ],
    pos,
    0xc5bec0,
    paint,
  )
  const inward = edge.map((p) => pos(p, [0.056, 0.004]))
  bead(B, inward, 0.0096, rubber, 60, 7, [s, 0, 0], true)
  bead(
    frame,
    edge.map((p) => pos(p, [0.081, -0.014])),
    0.011,
    soot,
    0,
    6,
    [s, 0, 0],
    true,
  )
  const jamb = (fn, toward) => {
    const y = seq(21, lower, knee)
    B.patch(
      y,
      [
        [0, 0.011],
        [0.46, 0.014],
        [0.886, 0.02],
        [1, 0.029],
      ],
      (h, [u, q]) => {
        const z = fn(h)
        return [s * mix(f.width(h, z) - 0.043, side - 0.003, u), h, z + q * toward]
      },
      0x252321,
      cloth,
    )
    frame.patch(
      y,
      [
        [0, 0.013],
        [0.65, 0.025],
        [1, 0.035],
      ],
      (h, [t, q]) => {
        const z = fn(h)
        return [s * mix(f.width(h, z) - 0.071, side - 0.061, t), h, z - q * toward]
      },
      0x222122,
      cloth,
    )
  }
  jamb(rearY, 1)
  jamb(frontY, -1)
  const fore = frontY(lower),
    aft = rearY(lower)
  const bar = [s * (side - 0.008), lower - 0.053, (fore + aft) * 0.5]
  frame.bar(...bar, 0.248, 0.103, fore - aft + 0.19, 0x1f1e1d, cloth)
  const span = fore - aft
  frame.bar(s * (side + 0.022), lower + 0.001, bar[2], 0.088, 0.011, span * 0.751, 0x8e8981, polished)
  for (const t of [-1, 1])
    frame.bar(s * (side + 0.022 + 0.033 * t), lower + 0.007, bar[2], 0.004, 0.0026, span * 0.744, soot)
  for (let k = -3; k <= 3; k++)
    frame.bar(
      s * (side + 0.022),
      lower + 0.0076,
      bar[2] + k * 0.021,
      0.042,
      0.0014,
      0.012,
      k === 0 ? 0xd8d0cb : 0x484848,
      metal,
    )
  // Striker loop sits inside a recess in the rear edge.
  const y = mix(lower, knee, 0.611),
    z = rearY(y)
  const cx = s * (side + 0.053)
  frame.bar(cx, y, z - 0.014, 0.073, 0.091, 0.027, 0x38393a, polished)
  const hook = [
    [cx, y + 0.017, z - 0.014],
    [cx, y + 0.017, z + 0.016],
    [cx, y + 0.014, z + 0.028],
    [cx, y - 0.014, z + 0.028],
    [cx, y - 0.017, z + 0.017],
    [cx, y - 0.017, z - 0.014],
  ]
  bead(frame, hook, 0.005, 0xb9b7b1, polished, 8)
  B.bar(s * (side + 0.061), y, z + 0.02, 0.067, 0.073, 0.016, soot)
  for (const t of [-1, 1]) {
    frame.rod([cx, y + t * 0.036, z - 0.012], [cx, y + t * 0.036, z + 0.001], 0.005, 0x9c9b99, polished, 6)
    const h = mix(lower, knee, t < 0 ? 0.205 : 0.777)
    const p = s * cut.side
    frame.bar(p - s * 0.019, h, cut.hinge + 0.048, 0.056, 0.056, 0.112, 0x98958f, metal)
    frame.rod([p, h - 0.047, cut.hinge], [p, h + 0.047, cut.hinge], 0.011, 0xcac7ba, polished, 9)
    B.bar(p - s * 0.035, h, cut.hinge - 0.022, 0.076, 0.045, 0.051, 0x77777a, metal)
    B.rod([p, h - 0.027, cut.hinge], [p, h + 0.027, cut.hinge], 0.017, 0x9b958f, metal, 9)
  }
}
function card(B, s, f) {
  const { d, knee, lower, frontY, rearY } = f
  const id = d.variant,
    hide = hides[id],
    thread = braid[id]
  const side = d.w - 0.188
  const point = (z, y, h = 0) => [s * (side - h), y, z]
  const lip = (k) => mix(lower + 0.023, knee - 0.058, k)
  const start = (k) => rearY(lip(k)) + 0.023,
    end = (k) => frontY(lip(k)) - 0.026
  const field = (k, t) => mix(start(k), end(k), t)
  const curve = (t) => 0.011 * sin(t * 3.141593)
  const panel = (u, [v, h]) => point(field(v, u), lip(v), h + curve(u))
  B.patch(
    20,
    [
      [0, -0.023],
      [0.022, 0.004],
      [0.039, 0.006],
      [0.127, 0.008],
      [0.987, 0.008],
      [1, -0.006],
    ],
    panel,
    0x242426,
    cloth,
  )
  B.patch(
    17,
    [
      [0.29, 0.011],
      [0.32, 0.022],
      [0.842, 0.025],
      [0.89, 0.026],
      [0.922, 0.018],
    ],
    panel,
    hide,
    cloth,
  )
  B.patch(
    18,
    [
      [0.897, 0.021],
      [0.912, 0.029],
      [0.958, 0.027],
      [1, 0.014],
      [1.053, -0.009],
    ],
    panel,
    0x212225,
    cloth,
  )
  const cap = (u, v) => {
    const z = field(1, u),
      outside = f.width(knee + 0.0001, z)
    return [s * mix(side - curve(u), outside - 0.014, v), mix(lip(1.034), knee - 0.012, v), z]
  }
  B.patch(16, 3, cap, 0x262323, cloth)
  bead(
    B,
    seq(21).map((t) => cap(t, 1)),
    0.013,
    0x131318,
    60,
    6,
  )
  const stripe = (u, v, h) => point(field(v, u), lip(v) + 0.012 * (u - 0.481), h + curve(u))
  for (const k of [0.746, 0.76]) {
    bead(
      B,
      seq(24, 0.043, 0.963).map((u) => stripe(u, k, 0.031)),
      0.002,
      thread,
      0,
      5,
    )
  }
  B.patch(
    21,
    [
      [0.773, 0.036],
      [0.784, 0.041],
      [0.812, 0.04],
      [0.818, 0.033],
    ],
    (u, [v, h]) => stripe(0.022 + 0.939 * u, v, h),
    0x838481,
    polished,
  )
  const hollow = (left, right, v, thick, h, colour, metal = cloth) => {
    const a = field(v, left),
      b = field(v, right)
    B.patch(
      24,
      [
        [0, 0.018],
        [0.083, h * 0.813],
        [0.246, h],
        [0.854, h],
        [1, h * 0.821],
        [1, 0.012],
      ],
      (u, [k, e]) => {
        const depth = sin(Math.PI * u)
        return point(
          mix(a, b, u),
          lip(v) + thick * (k - 0.45) + 0.024 * u,
          e * min(1, 0.2 + depth * 4) + 0.028,
        )
      },
      colour,
      metal,
    )
  }
  hollow(0.115, 0.79, 0.457, 0.076, 0.127, hide)
  hollow(0.061, 0.913, 0.17, 0.092, 0.053, 0x1b1c1f)
  hollow(0.592, 0.893, 0.667, 0.079, 0.028, 0x111315)
  // Satin release, inset finger pull, lock button and individual toggles.
  const x = field(0.45, 0.481)
  const p = lip(0.457) + 0.049
  B.bar(...point(x, p, 0.085), 0.105, 0.014, 0.206, 0x16181a, 60)
  for (let i = 0; i < 2; i++)
    for (const j of [-1, 1]) {
      const q = point(x + (i - 0.5) * 0.074, p + 0.009, 0.088 + j * 0.0214)
      B.bar(...q, 0.029, 0.016, 0.048, 0x26272a)
      q[1] += 0.009
      B.bar(...q, 0.014, 0.002, 0.005, 0xc0c9c5)
    }
  bead(
    B,
    seq(12).map((k) =>
      point(field(0.67, 0.68 + 0.165 * k), lip(0.67) + 0.008 + 0.024 * k, 0.058 + 0.043 * sin(k * 2.69)),
    ),
    0.0114,
    0xc8bfae,
    metal,
    7,
  )
  B.bar(...point(field(0.67, 0.846), lip(0.67) + 0.023, 0.072), 0.029, 0.026, 0.04, 0x18191a)
  B.bar(...point(field(0.67, 0.844), lip(0.67) + 0.035, 0.087), 0.004, 0.006, 0.016, 0xc1341e)
  const z = field(0.31, 0.837),
    y = lip(0.313)
  B.rod(point(z, y, 0.039), point(z, y, 0.059), 0.0803, 0x111316, 0, 27)
  for (const r of [0.076, 0.063, 0.056, 0.049, 0.041, 0.033, 0.026, 0.018]) {
    const path = seq(25, 0, tau).map((t) => point(z + r * cos(t), y + r * sin(t), 0.061))
    bead(
      B,
      path,
      r > 0.07 ? 0.0032 : 0.0012,
      r > 0.07 ? 0x747676 : 0x2f3434,
      r > 0.07 ? metal : 0,
      4,
      [s, 0, 0],
      true,
    )
  }
  B.bar(...point(field(0.095, 0.105), lip(0.092), 0.071), 0.019, 0.038, 0.102, 0x111212)
  B.bar(...point(field(0.095, 0.105), lip(0.092), 0.081), 0.011, 0.024, 0.082, 0x9c1d13, 124)
}
// The exterior camera can now look straight down between the rails.
// Support both front bolsters on their runners, from the low coupe
// cushion to the deeper truck squab.
function cushion(B, f, s) {
  const { d, lower, stretch } = f
  const skin = hides[d.variant],
    thread = braid[d.variant]
  const heel = d.height - 0.223 - 0.649
  const x = s * 0.392,
    z = d.utility ? 0.174 : d.gt ? -0.149 : d.variant === 7 ? -0.052 : 0.074
  const rear = stretch(z - 0.131),
    nose = stretch(z + 0.305),
    edge = 0.237
  const crown = (u, v, h = 0) => {
    const rim = 0.073 * (1 - Math.pow(max(0, 1 - abs(u)), 0.73)) ** 2
    const bolster = 0.039 * max(0, 1 - ((abs(u) - 0.82) / 0.18) ** 2)
    const y = heel + 0.031 * v + 0.011 * cos(v * 6.28) + rim + bolster + 0.013 * sin(v * 3.142)
    const p = clamp((v - 0.865) / 0.135)
    return [
      x + u * edge * (1 - 0.042 * v - 0.094 * p * p),
      y + h - 0.047 * p * p,
      mix(rear, nose, v) - 0.033 * u * u,
    ]
  }
  B.patch(seq(21, -1, 1), seq(13), crown, skin, cloth)
  const circle = [
    ...seq(20, -1, 1).map((t) => crown(t, 0)),
    ...seq(12)
      .slice(1)
      .map((t) => crown(1, t)),
    ...seq(20, 1, -1)
      .slice(1)
      .map((t) => crown(t, 1)),
    ...seq(12, 1, 0)
      .slice(1)
      .map((t) => crown(-1, t)),
  ]
  const base = min(heel - 0.054, lower + 0.125)
  B.patch(
    circle,
    [
      [0, 1],
      [0.047, 1.01],
      [0.112, 1.022],
      [0.28, 1.038],
      [0.418, 1.032],
      [0.5, 1.015],
      [0.88, 1],
      [1, 0.924],
    ],
    ([u, v, w], [q, h]) => [mix(x, u, h), mix(v, base, q), mix((rear + nose) * 0.5, w, h)],
    skin,
    cloth,
  )
  bead(B, circle, 0.003, thread, 0, 5, [0, 1, 0], true)
  for (const k of [-0.644, 0.644])
    bead(
      B,
      seq(16).map((v) => crown(k, v, 0.003)),
      0.0017,
      thread,
      0,
      4,
    )
  for (const f of [0.22, 0.71])
    bead(
      B,
      seq(14, -0.625, 0.625).map((u) => crown(u, f, 0.002)),
      0.002,
      trim,
      0,
      4,
    )
  const grip = s * 0.665,
    stem = base + 0.071
  B.oval(grip, stem, rear + 0.145, 0.018, 0.049, 0.105, trim, cloth, 14, 7)
  B.bar(grip + s * 0.016, stem + 0.005, rear + 0.152, 0.012, 0.019, 0.107, 0x767474, polished)
  const belt = x - s * 0.258
  B.bar(belt, heel + 0.063, rear + 0.071, 0.051, 0.064, 0.071, soot)
  B.bar(belt, heel + 0.095, rear + 0.071, 0.033, 0.015, 0.049, 0x972325)
  B.bar(x, lower + 0.072, (rear + nose) * 0.5, 0.442, 0.145, nose - rear, 0x141416, cloth)
}
function tub(B, f) {
  const { d, lower, knee } = f
  const span = d.utility ? 1.71 : 2.636
  const z = d.utility ? 0.241 : -0.273
  B.bar(0, lower - 0.071, z, 1.625, 0.137, span, 0x1b1c20, cloth)
  for (const s of sides) {
    cushion(B, f, s)
    B.bar(0.416 * s, lower + 0.016, 0.37, 0.502, 0.036, 0.715, 0x242427, cloth)
    for (let k = -3; k <= 3; k++)
      B.bar(s * 0.416 + 0.041 * k, lower + 0.036, 0.427, 0.016, 0.005, 0.285, 0x2f3035, 60)
    B.bar(0.413 * s, lower + 0.091, -0.085, 0.531, 0.148, 0.561, soot)
    for (const v of [-1, 1]) {
      B.bar(0.413 * s + v * 0.178, lower + 0.104, -0.016, 0.035, 0.108, 0.734, 0x2b2b2d, polished)
      B.bar(0.413 * s + v * 0.178, lower + 0.023, -0.016, 0.073, 0.032, 0.799, 0x15171a)
    }
    const front = f.frontY(knee)
    B.bar(s * 0.616, lower + 0.255, front + 0.122, 0.326, 0.59, 0.326, 0x222326, cloth)
    B.patch(
      10,
      8,
      (t, u) => {
        const y = mix(lower - 0.018, knee - 0.037, u)
        return [
          s * mix(d.w - 0.271, d.w - 0.214, u),
          y,
          mix(f.rearY(y) - 0.019, d.utility ? -0.738 : -1.353, t),
        ]
      },
      0x232126,
      cloth,
    )
  }
  B.bar(
    0,
    mix(lower, knee, 0.477),
    d.utility ? -0.653 : -1.435,
    1.511,
    knee - lower,
    0.091,
    0x222022,
    cloth,
  )
  B.bar(0, mix(lower, knee, 0.423), 1.07, 1.423, (knee - lower) * 0.778, 0.109, 0x141618, cloth)
}
export function fittings(id, form = section(id), raw = false) {
  const frame = new Panels(),
    leaf = new Panels()
  const edge = rim(form)
  for (const s of sides) {
    seal(frame, leaf, s, edge, form)
    card(leaf, s, form)
  }
  tub(frame, form)
  return [frame, leaf].map((B, i) => {
    const mesh = B.build()
    if (raw) return { mesh, swing: i === 1 }
    pack(mesh, id, panelLight(id, i))
    const K = mesh.attributes.tint.array
    // Fallback during procedural previews before the charts are available.
    if (!mesh.userData.measured)
      for (let j = 1; j < K.length; j += 4) K[j] = (K[j] & 255) + (i ? 45 : 39) * 256
    return { mesh, swing: i === 1 }
  })
}
export function operate(shape, id) {
  const form = section(id)
  divide(shape.body, form, fittings(id, form))
  divide(shape.windows, form)
  return shape
}
