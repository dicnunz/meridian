// Training wires and vine stems above the rolls. Yellow citrus and
// hanging fuchsias introduce a finer scale to the waterfront walks.
import { iron, leaf, amber, stone, cedar, teal, gilt } from './joiner.js'
import { streets } from './lots.js'
import { toss } from './book.js'
import { leaflet, oval } from './barrows.js'
import { flower } from './bloom.js'
const { sin, cos, PI } = Math
const white = 0xffffff,
  soil = 0x37291d
const leaves = [0x32592a, 0x41672d, 0x7c8837, 0x386638, 0x799038, 0x425516, 0x4e7939]
const flowerBed = 0xbb5e44
function vine(f) {
  const dice = toss(16157)
  function position(t) {
    return [
      3.73 * (t - 0.5),
      0.12 + 0.084 * sin(13 * t) - 0.094 * sin(17 * t),
      -0.102 + 0.047 * cos(17 * t),
    ]
  }
  const n = f.detail ? 24 : f.mid ? 15 : 11
  for (let i = 0; i < n; i++) {
    const t = (i + 0.441 * dice()) / n
    const [x, y, z] = position(t)
    if (f.mid) f.beam(position(i / n), position((i + 1) / n), 0.034, 0x75431f, 2)
    for (let j = 0; j < (f.detail ? 10 : 4); j++) {
      const hue = leaves[(i + 3 * j) % 7]
      const a = dice() * 5.671
      leaflet(
        f,
        x,
        y,
        z,
        a,
        (f.detail ? 0.144 : 0.216) + 0.19 * dice(),
        0.062 + dice() * 0.062,
        0.333 * dice() - 0.171,
        hue,
        67,
      )
    }
    if (i % 7 === 1 || dice() > 0.7) continue
    const length = 0.359 + dice() * 0.426
    const dx = 0.14 * cos(35 * t),
      dz = 0.217 + 0.163 * sin(31 * t)
    const at = (a) => [x + dx * a + 0.036 * cos(a * 8) * a, y - a * length, z + dz * a + 0.022 * sin(a * 9)]
    const steps = f.detail ? 8 : f.mid ? 5 : 3
    for (let j = 0; j < steps; j++) {
      const d = j / steps,
        b = (j + 1) / steps
      const a = j * 2.431 + t * 4
      const [u, v, w] = at(d)
      const r = 0.114 * (1 - 0.557 * d)
      if (f.mid) f.beam(at(d), at(b), 0.015, leaf, 11)
      if (f.detail) {
        leaflet(f, u, v, w, a, 0.167 * (1 - d * 0.66), 0.059, -0.098, leaves[i % 7], 67)
        const q = [u + 0.071 * cos(a), v - 0.056, w + 0.067 * sin(a)]
        oval(f, ...q, r, r * 1.081, r * 0.892, white, -67, 5, 3, 0, 0.8)
        if (f.near && j % 3 === 1) flower(f, q[0], q[1], q[2] + 0.061, r * 1.113, a, 1.9, white, 1)
      } else f.dome(u, v - 0.047, w, r * 1.391, r * 1.546, white, -67, 5, 2)
    }
  }
  if (!f.mid) return
  for (let x of [-1.62, 0, 1.62]) f.beam([x, 0, -0.401], [x, 0.16, -0.067], 0.024, iron, 7)
}
function lemon(f) {
  const n = f.detail ? 26 : f.mid ? 12 : 7
  f.turned(
    0,
    0,
    0,
    [
      [0.0, 0.263],
      [0.056, 0.275, stone, 17],
      [0.119, 0.241, teal, 7],
      [0.521, 0.361, white, -66],
      [0.571, 0.387, gilt, 1],
      [0.639, 0.376, white, -66],
      [0.66, 0.321, stone, 17],
      [0.581, 0.316, white, -66],
      [0.581, 0, soil, 0],
    ],
    n,
  )
  f.tube(0, 0.553, 0, 0.041, 0.681, cedar, 2, 7, 0.028)
  if (f.detail) {
    for (let y of [0.184, 0.273, 0.393])
      f.turned(
        0,
        y,
        0,
        [
          [0, 0.215 + y * 0.296],
          [0.029, 0.227 + y * 0.294, gilt, 1],
        ],
        n,
      )
    for (let j = 0; j < 17; j++) {
      leaflet(f, 0, 0.607, 0, j * 2.457, 0.118 + 0.161 * sin(j * 1.827), 0.039, 0.117, leaves[j % 6], 67)
    }
  }
  const dice = toss(85695)
  const count = f.near ? 42 : f.detail ? 29 : f.mid ? 19 : 12
  for (let i = 0; i < count; i++) {
    const angle = i * 2.399,
      u = cos(angle),
      v = sin(angle)
    const h = dice() * 0.732
    const radius = 0.047 + sin((PI * h) / 0.732) * (0.182 + dice() * 0.121)
    const y = 0.944 + h,
      x = radius * u,
      z = radius * v
    if (f.detail) f.beam([0, 1.143, 0], [x, y, z], 0.012, leaf, 2)
    const l = f.detail ? 0.117 : 0.286
    for (let j = 0; j < (f.detail ? 5 : 3); j++) {
      const a = angle + j * 2.399
      leaflet(
        f,
        x,
        y,
        z,
        a,
        l + dice() * 0.096,
        l * 0.529,
        dice() * 0.261 - 0.126,
        leaves[(j * 2 + i) % 7],
        67,
      )
    }
    if (i % 2 === 0) {
      if (f.mid)
        oval(
          f,
          x + 0.048 * u,
          y - 0.057,
          z + 0.045 * v,
          0.061,
          0.079,
          0.058,
          i % 4 ? amber : 0xffc61d,
          63,
          f.detail ? 8 : 5,
          f.detail ? 5 : 3,
        )
      else f.dome(x, y - 0.077, z, 0.097, 0.117, amber, 67, 5, 2)
    }
  }
}
function bloom(f) {
  f.box(0, 0.074, 0.069, 1.501, 0.264, 0.389, flowerBed, 4)
  f.box(0, 0.199, 0.066, 1.569, 0.086, 0.456, 0xe18757, 4)
  f.patch(0, 0.243, 0.067, 1.396, 0.331, soil)
  if (f.mid) {
    for (let s of [-1, 1]) {
      f.box(s * 0.583, 0.043, 0.287, 0.047, 0.299, 0.037, iron, 1)
      f.box(s * 0.584, -0.114, -0.029, 0.048, 0.046, 0.674, iron, 1)
      f.beam([s * 0.581, -0.468, -0.261], [s * 0.581, -0.11, 0.139], 0.04, iron, 7)
    }
  }
  const dice = toss(161758)
  const n = f.detail ? 22 : 14
  for (let i = 0; i < n; i++) {
    const x = (dice() - 0.5) * 1.433,
      z = 0.086 + 0.293 * dice(),
      h = 0.298 + 0.287 * dice()
    const a = dice() * 6.283
    const r = 0.083 + 0.061 * dice()
    if (f.detail) f.beam([x, 0.237, 0.069], [x, h, z], 0.012, leaf, 11)
    for (let j = 0; j < (f.mid ? 4 : 2); j++)
      leaflet(f, x, 0.264, z, a + j * 1.56, 0.161, 0.081, h * 0.683 - 0.074, leaves[(i + j) % 7], 67)
    if (f.near) flower(f, x, h, z, r, a, dice() * 1.492, white, 1)
    else if (f.mid) oval(f, x, h, z, r * 0.806, r * 0.877, r * 0.783, white, -67, 6, 3)
    else f.dome(x, h - 0.086, z, r, r, white, -67, 5, 2)
  }
}
export function creepers(add) {
  const m = streets().fittings
  add('bougainvillea', vine, m.vine, [4, 9, 22, 53], [0, 0, 8, 28])
  add('windowsill', bloom, m.flowers, [5, 11, 27, 64], [0, 0, 9, 34])
  add('pot-lemon', lemon, m.pots, [3.62, 7.13, 16.4, 46], [0, 0, 6.2, 29])
}
