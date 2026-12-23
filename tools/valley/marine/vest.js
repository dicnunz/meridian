// A compact horseshoe life jacket. Each chamber follows the sternum,
// rolls up over the shoulder and ends at the back yoke. The trim,
// reflective tape and stitched strips are offsets of the same surface.
import {
  Shed,
  F,
  X,
  Y,
  Z,
  plus,
  sub,
  add,
  mul,
  norm,
  TAU,
  PI,
  sin,
  cos,
  soft,
  abs,
  min,
  max,
  sides,
  list,
  lerp,
  at,
  steel,
  nickel,
  black,
  deep,
  lead,
  brass,
} from './draw.js'
import { helmHub } from '../../../src/helmPose.js'

const centre = helmHub[0],
  web = 0x202c31,
  pipe = 0x0c1b23,
  chamois = 0xbd8652
const cloth = 0xbb5227,
  burnt = 0x943917,
  tape = 0xd9d2b3
const buckle = 0x293134,
  burnish = 0x485454
const stations = [
  // lateral position, height, fore and aft, radii
  [0.09, 1.132, 0.031, 0.028, 0.011],
  [0.082, 1.143, 0.028, 0.058, 0.029],
  [0.081, 1.198, 0.029, 0.066, 0.038],
  [0.084, 1.276, 0.047, 0.071, 0.047],
  [0.087, 1.372, 0.069, 0.073, 0.053],
  [0.096, 1.446, 0.087, 0.072, 0.052],
  [0.127, 1.506, 0.109, 0.064, 0.05],
  [0.134, 1.536, 0.176, 0.055, 0.035],
  [0.133, 1.532, 0.239, 0.054, 0.041],
  [0.129, 1.502, 0.302, 0.055, 0.043],
  [0.124, 1.444, 0.331, 0.053, 0.027],
  [0.106, 1.347, 0.347, 0.049, 0.023],
  [0.098, 1.319, 0.352, 0.021, 0.012],
]
const n = stations.length - 1
function curve(t) {
  const s = max(0, min(t, n))
  const i = min(n - 1, Math.floor(s))
  const a = stations[max(0, i - 1)],
    b = stations[i],
    c = stations[i + 1],
    d = stations[min(n, i + 2)]
  const v = s - i
  return b.map(
    (x, j) =>
      x +
      v *
        0.5 *
        (c[j] - a[j] + v * (2 * a[j] - 5 * x + 4 * c[j] - d[j] + v * (-a[j] + 3 * x - 3 * c[j] + d[j]))),
  )
}
function chamber(B, k) {
  function surface(t, v, d = 0) {
    const axis = curve(t),
      [x, y, z, l, r] = axis
    const p = curve(t - 0.017),
      q = curve(t + 0.017)
    const bend = norm([0, q[2] - p[2], p[1] - q[1]])
    const phi = TAU * v
    const h = k * (x + l * soft(cos(phi), 0.728))
    const crease =
      0.0013 * sin(10.27 * t + k + 0.86 * cos(3.1 * phi)) + 0.0007 * cos(19.7 * t - 0.23 * sin(phi))
    return plus([centre + h, y, z], bend, (r + d + crease) * soft(sin(phi), 0.729))
  }
  function band(a, b, v, w, h, c, m = F.pack, j = 12, l = 2) {
    B.patch(j, l, (s, t) => surface(lerp(a, b, t), lerp(v, w, s), h), c, m)
  }
  B.patch(24, 64, (s, t) => surface(t * n, s), cloth, F.pack)
  for (const t of [0, n]) {
    const p = curve(t)
    B.patch(24, 1, (u, v) => (v ? surface(t, u) : [centre + k * p[0], p[1], p[2]]), burnt, F.pack)
  }
  // Edge welts and coarse double needle stitching along the seam.
  for (const side of [0.022, 0.477]) {
    B.rope(
      list(44, (t) => surface(0.111 + t * (n - 0.222), side, 0.003)),
      0.0034,
      pipe,
      F.weave,
      6,
    )
    let w = side > 0.25 ? -0.014 : 0.014
    for (let i = 0; i < 42; i++) {
      let at = 0.859 + 0.127 * i
      band(at, at + 0.067, side + w, side + w + 0.003, 0.002, chamois, F.stitch, 1, 1)
    }
  }
  // Two lengths of silver tape dress both the front and the shoulder.
  for (const a of [4.382, 7.431]) {
    band(a - 0.067, a + 0.693, 0.117, 0.383, 0.0019, burnt, F.pack, 12, 7)
    band(a, a + 0.591, 0.127, 0.373, 0.003, tape, F.tape, 12, 6)
    band(a + 0.167, a + 0.203, 0.127, 0.373, 0.0032, steel, F.tape, 12, 1)
  }
  const keep = (u, w) => surface(u, w, 0.004)
  for (const a of [1.64, 2.137]) band(a, a + 0.203, 0.059, 0.441, 0.002, web, F.weave, 13, 3)
  if (k === 1) {
    // Radio whistle, threaded through a short retaining loop.
    const start = surface(3.114, 0.164, 0.009),
      end = surface(3.807, 0.165, 0.014)
    B.rod(start, end, 0.012, brass, F.enamel, 10, 0.009)
    B.rod(at(end, -0.008), at(end, 0.006), 0.009, pipe, F.tyre, 8, 0.007)
    B.rod(plus(start, X, -0.013), plus(start, X, 0.014), 0.003, steel, F.chrome, 6)
    B.rope(
      [keep(3.217, 0.082), plus(keep(3.245, 0.166), Z, -0.023), keep(3.237, 0.237)],
      0.006,
      deep,
      F.weave,
      6,
      Y,
    )
  } else {
    // The pull is on the wearer's left, above the wet end of the web.
    const tab = surface(1.387, 0.129, 0.001)
    B.rope(
      [tab, add(tab, [0.016, -0.027, -0.009]), add(tab, [0.012, -0.058, -0.016])],
      0.002,
      steel,
      F.cord,
      5,
      Z,
    )
    B.round(add(tab, [0.011, -0.059, -0.017]), [0.017, 0.006, 0.008], 0.477, 0xd39a2c, F.enamel, 13, 6)
  }
}
function closure(B) {
  // Locking side-release buckle, slider and folded end of webbing.
  const y = 1.197,
    z = -0.017
  for (let k of sides) {
    const at = (u, v, w) => [centre + k * (0.031 + 0.182 * u), y + v, z + 0.037 * u + 0.088 * u ** 3 + w]
    B.patch(16, 1, (s, t) => at(s, t ? 0.016 : -0.016, 0), web, F.weave)
    for (let h of [-0.016, 0.016]) {
      B.rope(
        list(18, (t) => at(t, h, 0)),
        0.0015,
        black,
        F.weave,
        5,
        Y,
      )
      for (let j = 0; j < 21; j++) {
        const t = j / 23
        B.patch(1, 1, (s, v) => at(t + s * 0.026, h * 0.817 + v * 0.0018, -0.001), burnish, F.weave)
      }
    }
  }
  B.round([centre, y, z], [0.042, 0.021, 0.008], 0.262, buckle, F.tyre, 18, 8)
  B.round([centre - 0.008, y, z - 0.006], [0.023, 0.019, 0.006], 0.361, burnish, F.iron, 12, 7)
  for (const s of sides) {
    B.box(centre + 0.022, y + s * 0.021, z - 0.002, 0.021, 0.005, 0.009, deep, F.tyre)
    B.box(centre + 0.022, y + s * 0.018, z - 0.003, 0.017, 0.004, 0.007, burnish, F.tyre)
  }
  for (let i = -1; i <= 1; i++)
    B.rod(
      [centre - 0.016, y + i * 0.007, z - 0.012],
      [centre + 0.002, y + i * 0.007, z - 0.012],
      0.0012,
      web,
      F.tyre,
      7,
    )
  B.round([centre - 0.101, y, z + 0.014], [0.014, 0.021, 0.011], 0.213, web, F.weave, 12, 7)
  B.box(centre, 1.357, 0.041, 0.088, 0.029, 0.003, black, F.weave)
  B.round([centre + 0.014, 1.357, 0.034], [0.011, 0.022, 0.008], 0.352, lead, F.iron, 10, 6)
  B.rod([centre - 0.033, 1.357, 0.031], [centre - 0.016, 1.357, 0.03], 0.009, burnt, F.tyre, 6)
}
export function jacket() {
  const B = new Shed()
  for (let k of sides) chamber(B, k)
  closure(B)
  B.round([centre, 1.352, 0.355], [0.147, 0.101, 0.019], 0.417, burnt, F.pack, 25, 11)
  B.round([centre, 1.358, 0.37], [0.108, 0.04, 0.014], 0.472, tape, F.tape, 22, 9)
  B.rope(
    list(25, (t) => [
      centre - 0.128 * cos(PI * t),
      1.514 + 0.031 * sin(PI * t),
      0.29 + 0.022 * sin(PI * t),
    ]),
    0.041,
    cloth,
    F.pack,
    15,
    Z,
  )
  return B.made()
}
