import {
  F,
  Shed,
  add,
  mul,
  at,
  plus,
  soft,
  norm,
  sides,
  X,
  Y,
  Z,
  white,
  ivory,
  steel,
  teak,
  honey,
  nickel,
  deep,
  navy,
  red,
  leaf,
  lead,
  black,
  gold,
  brass,
  cos,
  sin,
  TAU,
  list,
  tone,
  PI,
  min,
  max,
} from './draw.js'
import { anchors } from '../../../src/valley/keel/pattern.js'
import { boxes, crateAt, pneumatic } from '../../../src/valley/keel/pontoons.js'
import { pseudo } from '../../../src/works/casting.js'
import { horn, coil } from './fittings.js'
const indigo = 0x335266,
  teal = 0x1c474a,
  pine = 0x866850,
  tar = 0x3f352d,
  straw = 0xc5a578,
  rope = 0xb5976f
const tide = 0x526143,
  down = mul(Y, -1),
  stain = 0x604d40
function wharf(B) {
  B.box(0, 0.683, -28.75, 5.296, 0.502, 58.5, tar, F.wood)
  for (const k of sides) {
    B.box(k * 14.335, 0.697, -34, 23.33, 0.496, 3.519, tar, F.wood)
    B.box(k * 2.667, 0.655, -28.72, 0.036, 0.341, 58.446, stain, F.wood)
    for (let q of sides) B.box(k * 14.336, 0.674, -34 + q * 1.766, 23.318, 0.329, 0.042, stain, F.oak)
  }
  const random = pseudo(1906211)
  function plank(n, start, end, origin, u, v, length, m) {
    const sep = (end - start) / n
    for (let i = 0; i < n; i++) {
      const a = start + sep * i + 0.0039,
        b = start + sep * (i + 1) - 0.0038
      const c = tone(pine, 0.874 + 0.234 * random() - 0.124 * (i % 19 === 0))
      const y = 1.042 - (i && i + 1 < n ? random() * 0.004 : 0)
      const x = length / 2 - random() * 0.007
      const point = (s, along, h) => add(plus(plus(origin, v, s), u, along), [0, y + h, 0])
      const rows = [
        [a, -0.098],
        [a, -0.007],
        [a + 0.006, 0],
        [b - 0.006, 0],
        [b, -0.007],
        [b, -0.098],
      ]
      const pair = rows.map(([s, h]) => [point(s, -x, h), point(s, x, h)])
      // Signed longitudinal offsets avoid any UV seam across the
      // stepped board ends. End grain darkens where the tide wets it.
      const j = m === F.oak ? 1 : -1
      for (let h = 0; h < 5; h++) {
        const [p, q] = pair[h],
          [r, s] = pair[h + 1]
        const mid = h === 2,
          cut = h === 1 || h === 3
        const paint = mid ? c : cut ? tone(c, 1.121) : tone(c, 0.571)
        if (mid) {
          // Give the occlusion field its own support as the planks
          // pass posts, stanchions and the bows of the two skiffs.
          const steps = j > 0 ? 10 : 7
          B.patch(steps, 1, (u, v) => point(v ? b - 0.006 : a + 0.006, (u * 2 - 1) * x, 0), paint, m)
        } else if (j > 0) B.quad(p, r, s, q, paint, m)
        else B.quad(p, q, s, r, paint, m)
      }
      for (const a of [0, 1]) {
        B.quad(pair[0][a], pair[1][a], pair[4][a], pair[5][a], tone(c, 0.739), F.aged)
        B.quad(pair[1][a], pair[2][a], pair[3][a], pair[4][a], tone(c, 0.934), F.aged)
      }
    }
  }
  plank(263, -58, 0.5, [0, 0, 0], X, Z, 5.37, F.oak)
  for (let s of sides) plank(103, s < 0 ? -26 : 2.691, s < 0 ? -2.691 : 26, [0, 0, -34], Z, X, 3.58, F.wood)
  for (let k of sides) {
    for (let q of sides) {
      const x = k * 14.34,
        z = -34 + q * 1.764
      B.box(x, 0.883, z, 23.323, 0.136, 0.076, tar, F.wood)
      B.box(x, 0.91, z + 0.042 * q, 23.322, 0.054, 0.016, stain, F.iron)
    }
    for (let [a, b] of [
      [-0.417, 32.192],
      [35.812, 57.98],
    ]) {
      const p = -(a + b) / 2,
        x = k * 2.688
      B.box(x, 0.894, p, 0.089, 0.134, b - a, tar, F.wood)
      B.box(x + 0.047 * k, 0.901, p, 0.017, 0.045, b - a, lead, F.iron)
    }
  }
  B.box(0, 0.843, -58.019, 5.399, 0.2, 0.049, black, F.tyre)
  B.box(0, 0.784, -58.047, 5.399, 0.057, 0.018, brass, F.bronze)
}
function pile(B, x, s, high, lamp, wrap = true) {
  const p = [x, 0, -s]
  B.turn(
    p,
    Y,
    [
      [-1.188, 0.195],
      [0.101, 0.194],
      [0.29, 0.195, tide, F.aged],
      [0.519, 0.187, tar, F.aged],
      [high - 0.082, 0.166, stain, F.aged],
      [high - 0.063, 0.189, lead, F.iron],
      [high, 0.19, lead, F.iron],
      [high + 0.029, 0.159, steel, F.lead],
      [high + 0.043, 0, lead, F.iron],
    ],
    tar,
    F.aged,
    13,
  )
  B.detail(1, () => {
    for (let y of [high - 0.095, 0.482]) {
      B.rod(at(p, y - 0.031), at(p, y + 0.032), 0.194, lead, F.lead, 14, 0.193, false)
    }
    if (wrap)
      for (let i = 0; i < 4; i++) {
        const a = at(p, high - 0.282 + i * 0.029)
        B.rope(
          list(20, (t) => add(a, [0.18 * cos(t * TAU), 0.011 * (t - 0.5), 0.18 * sin(t * TAU)])),
          0.0156,
          rope,
          F.cord,
          6,
          Y,
        )
      }
    for (let j = 0; j < 6; j++) {
      const t = (TAU * j) / 6
      const d = [cos(t), 0, sin(t)]
      const a = plus(at(p, high - 0.029), d, 0.185)
      B.rod(a, plus(a, d, 0.013), 0.014, brass, F.bronze, 7, 0.012)
    }
  })
  if (!lamp) return
  const c = at(p, 4.302)
  B.turn(
    c,
    Y,
    [
      [-2.729, 0.112],
      [-2.594, 0.119],
      [-2.568, 0.068, brass, F.bronze],
      [-0.513, 0.053],
      [-0.492, 0.085],
      [-0.374, 0.096],
      [-0.267, 0.177],
      [-0.233, 0.171],
      [-0.22, 0.144, brass, F.bronze],
      [-0.156, 0.156, ivory, F.glow],
      [0.131, 0.133, ivory, F.glow],
      [0.192, 0.252],
      [0.221, 0.254],
      [0.273, 0.231],
      [0.354, 0.066],
      [0.406, 0.043, brass, F.bronze],
      [0.43, 0, brass, F.bronze],
    ],
    teal,
    F.green,
    14,
  )
  B.detail(1, () => {
    for (let j = 0; j < 8; j++) {
      const t = j * PI * 0.25
      B.rod(
        add(c, [0.184 * cos(t), -0.225, 0.184 * sin(t)]),
        add(c, [0.154 * cos(t), 0.209, 0.154 * sin(t)]),
        0.012,
        teal,
        F.green,
        7,
        0.009,
        false,
      )
    }
    B.turn(
      c,
      Y,
      [
        [-0.041, 0.177],
        [-0.028, 0.177],
      ],
      brass,
      F.bronze,
      18,
    )
  })
}
// Pneumatic fenders hang from storage loops and can be replaced
// without undoing either of the two lines leading to the launch.
function pads(B) {
  for (let i = 0; i < 2; i++) {
    const s = pneumatic.at[i],
      x = pneumatic.edge
    const q = [x, 0, -s]
    B.turn(
      q,
      Y,
      [
        [0.237, 0.057],
        [0.299, 0.126],
        [0.384, 0.162, ivory, F.tyre],
        [0.757, 0.162, ivory, F.tyre],
        [0.839, 0.13, indigo, F.ink],
        [0.923, 0.046],
        [0.958, 0.028],
        [0.959, 0.003],
      ],
      navy,
      F.tyre,
      18,
    )
    B.detail(1, () => {
      for (let j = 0; j < 10; j++) {
        const a = (TAU * j) / 10
        const p = add(q, [0.159 * cos(a), 0.362, 0.159 * sin(a)])
        B.rod(p, at(p, 0.413), 0.0058, 0xcdceb8, F.tyre, 6, 0.0058, false)
      }
      B.turn(
        q,
        Y,
        [
          [0.702, 0.164],
          [0.717, 0.164],
        ],
        red,
        F.ink,
        20,
      )
    })
    for (let j = 0; j < 2; j++) {
      const end = add(q, [0.397, 1.081, 0.173 * (j - 0.5)])
      B.rod(at(end, -0.05), end, 0.026, steel, F.lead, 9)
      B.rope(
        [
          at(q, 0.917),
          at(q, 0.978),
          add(q, [0.037, 1.02, 0]),
          add(q, [0.151, 1.067, 0.063 * (j - 0.5)]),
          end,
        ],
        0.011,
        tar,
        F.cord,
      )
    }
    horn(B, [anchors[0], 1.046, -anchors[i + 2]], 0.391, 0.053, F.lead, nickel)
  }
}

function ring(B, x, s, h) {
  const origin = [x, h, -s]
  const pt = (t, r) => plus(plus(origin, Y, r * sin(t)), Z, r * cos(t))
  // Quartered cork life ring with four linen bands, a braided line and
  // the two angle brackets. Stand it up on the landward side of the cap.
  for (let i = 0; i < 8; i++) {
    const arc = i % 2 ? 0.226 : PI / 2 - 0.226,
      a = PI * 0.5 * Math.floor(i * 0.5) + (i % 2 ? PI / 2 - 0.226 : 0)
    B.patch(
      i % 2 ? 4 : 14,
      11,
      (u, v) => {
        const r = i % 2 ? 0.0648 : 0.062
        return plus(pt(a + u * arc, 0.277 + r * cos(TAU * v)), X, r * sin(TAU * v))
      },
      i % 2 ? white : 0xcf391f,
      F.shell,
    )
  }
  const cord = list(63, (t) => pt(TAU * t - 0.113, 0.341 + 0.041 * Math.abs(sin(2 * TAU * t))))
  B.rope(cord, 0.011, straw, F.cord, 7, X)
  for (let k of sides) {
    const p = add(origin, [0.089, -0.181, k * 0.245])
    B.bar(p, plus(p, X, -0.167), 0.041, 0.037, Y, teal, F.green)
    B.bar(p, add(p, [0.071, 0.184, -k * 0.197]), 0.062, 0.036, X, teal, F.green)
    B.screw(add(p, [-0.085, 0, 0]), 0.017, mul(X, -1))
  }
}
function store(B, s) {
  const x = crateAt(s)
  const p = [x, 1.417, -s]
  const c = s === 6 ? 0x597063 : 0x896443
  B.box(...p, 0.798, 0.732, 0.813, tone(c, 0.566), F.oak)
  B.box(x, 1.811, -s, 0.861, 0.056, 0.862, tone(c, 1.125), F.oak)
  B.detail(1, () => {
    for (let i = -3; i <= 3; i++) {
      const w = tone(c, 1 + 0.062 * sin(i * 7.046 + s))
      B.box(x + 0.117 * i, 1.855, -s, 0.112, 0.039, 0.871, tone(w, 1.114), F.wood)
      for (let k of sides) {
        B.box(x + 0.113 * i, 1.413, -s + k * 0.411, 0.11, 0.699, 0.023, w, F.aged)
        B.box(x + k * 0.402, 1.413, -s + 0.117 * i, 0.024, 0.699, 0.113, w, F.aged)
      }
    }
    for (const a of sides) {
      for (const h of [1.103, 1.753]) {
        B.box(x + 0.426 * a, h, -s, 0.026, 0.109, 0.897, tone(c, 1.094), F.wood)
        B.box(x, h, -s + 0.441 * a, 0.862, 0.104, 0.032, c, F.oak)
      }
      const q = x + a * 0.431
      B.bar([q, 1.146, -s - a * 0.321], [q, 1.689, -s + a * 0.324], 0.019, 0.103, X, c, F.wood)
      for (const k of sides) {
        B.box(x + 0.298 * a, 1.442, -s + 0.448 * k, 0.053, 0.779, 0.022, lead, F.lead)
        B.box(x + 0.298 * a, 1.844, -s + 0.447 * k, 0.048, 0.051, 0.028, nickel, F.lead)
        for (const h of [1.11, 1.396, 1.719]) B.screw([x + 0.298 * a, h, -s + k * 0.459], 0.012, mul(Z, k))
      }
      B.box(x + 0.298 * a, 1.877, -s, 0.047, 0.012, 0.893, lead, F.lead)
      B.box(x, 1.481, -s + 0.426 * a, 0.41, 0.183, 0.011, 0xb9aa89, F.aged)
      B.plate([x, 1.481, -s + 0.433 * a], mul(X, 0.397 * a), mul(Y, 0.177), F.serial)
    }
  })
}
export function pier() {
  const B = new Shed()
  wharf(B)
  pads(B)
  for (let k of sides) {
    for (let j = 0; j < 12; j++) {
      const s = 2 + j * 5
      if (Math.abs(s - 34) < 3.8) continue
      pile(B, k * 2.46, s, 1.598, j % 3 === 0 && k === 1, k === -1 || j % 4 === 3)
    }
    for (let j = 1; j <= 5; j++)
      for (let a of sides) pile(B, k * j * 5.09, 34 + 1.56 * a, 1.385, false, false)
  }
  for (let s of boxes) store(B, s)
  for (const [x, s, h] of [
    [2.211, 17, 1.631],
    [2.216, 47, 1.624],
  ])
    ring(B, x, s, h)
  B.detail(2, () => {
    coil(B, [-2.211, 1.046, -39.768], 0.339, 0.0216, rope, -1)
    coil(B, [crateAt(16) - 0.088, 1.875, -16], 0.294, 0.0216, straw)
    coil(B, [11.34, 1.046, -32.675], 0.371, 0.0231, rope)
  })
  const g = B.made()
  const a = g.attributes.tint.array
  for (let i = 3; i < a.length; i += 4) a[i] += F.pier
  return g
}
