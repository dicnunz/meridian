// Everyday belongings. Origins are the carrying grips, the jacket
// seam, the middle of a cup and the fold of the evening newspaper.
import { pivot, bevel, turned, pathOf, pipe, patch } from '../../craft.js'
import { PI, M, C, jewel, remap } from '../iron.js'
import { print, prints } from '../press.js'
const { sin, cos, pow } = Math
const trim = 0x5e3123,
  stitch = 0xb4754c,
  thread = 0xdeb781,
  strap = 0x703a26
function luggage(B) {
  const shell = 0x84402b
  const y = -0.292
  bevel(B, 0, y, 0, 0.163, 0.397, 0.512, 0.039, shell, M.wood)
  // Wrapped edge, recessed handle, two hinge straps, clasps and
  // folded name tag on the outer (left) panel.
  for (let s of [-1, 1]) {
    let x = 0.083 * s
    for (let top of [-1, 1]) {
      let v = y + top * 0.176
      B.box(x, v, 0, 0.008, 0.015, 0.455, trim, M.wood)
      B.box(x * 1.061, v + top * 0.002, 0, 0.001, 0.0016, 0.439, thread, M.lace)
      for (let k of [-1, 1]) {
        bevel(B, x * 0.79, v, k * 0.229, 0.048, 0.054, 0.059, 0.013, C.brass, M.brass, { coarse: true })
        jewel(B, x * 1.102, v, k * 0.235, 0.005, 0.005, C.brass, M.brass, 6, 3)
      }
    }
    for (let k of [-1, 1]) {
      const z = 0.146 * k
      B.box(x, y, z, 0.009, 0.366, 0.034, strap, M.wood)
      for (let i of [-1, 1]) B.box(1.063 * x, y, z + 0.012 * i, 0.0013, 0.33, 0.0015, stitch, M.lace)
      B.box(0, y + 0.201, z, 0.117, 0.01, 0.034, strap, M.wood)
      B.box(x * 1.1, y + 0.121, z, 0.014, 0.032, 0.042, C.copper, M.copper)
      B.box(x * 1.2, y + 0.121, z, 0.007, 0.018, 0.028, C.brass, M.brass)
      B.box(x, y, 0.251 * k, 0.006, 0.319, 0.01, trim, M.wood)
      B.box(x * 0.85, -0.509, 0.17 * k, 0.032, 0.026, 0.043, rubber, M.rubber)
    }
  }
  for (let k of [-1, 1]) {
    B.box(0, -0.086, k * 0.082, 0.053, 0.016, 0.045, C.brass, M.brass)
    B.box(0, -0.069, k * 0.082, 0.014, 0.032, 0.019, C.copper, M.brass)
  }
  pipe(
    B,
    pathOf(14, (t) => [0, -0.057 + 0.056 * pow(Math.max(0, sin(PI * t)), 0.37), 0.164 * (t - 0.5)]),
    0.0132,
    trim,
    M.wood,
    7,
  )
  B.box(-0.089, y - 0.009, 0.013, 0.009, 0.089, 0.136, trim, M.wood)
  pivot(B, -0.094, y - 0.009, 0.013, -PI * 0.5, () => {
    print(B, 0, 0, 0.002, 0.123, 0.074, 'runner')
    print(B, 0.066, -0.073, 0.001, 0.063, 0.061, 'stamp')
  })
}
const rubber = 0x231e1b
function provisions(B) {
  // Waxed linen shopping sack drawn in at each grip, a wrapped
  // bottle, a loaf, a few green stems and three oranges.
  const colour = 0xbf8b52,
    top = -0.161
  bevel(B, 0, -0.307, 0, 0.144, 0.299, 0.311, 0.017, colour, M.awning, { plump: 0.01, wave: 0.006 })
  for (const k of [-1, 1]) {
    B.box(0.074 * k, top - 0.018, 0, 0.006, 0.043, 0.297, 0xb47644, M.awning)
    B.box(0.074 * k, -0.411, 0, 0.006, 0.027, 0.297, 0x7b4226, M.awning)
    pipe(
      B,
      pathOf(16, (t) => [
        k * (0.071 - 0.056 * sin(PI * t)),
        -0.206 + 0.209 * pow(Math.max(0, sin(PI * t)), 0.557),
        (t - 0.5) * 0.174,
      ]),
      0.008,
      0x713921,
      M.lace,
      5,
    )
    for (let c of [-1, 1]) B.box(0.077 * k, -0.198, 0.087 * c, 0.008, 0.027, 0.019, 0x67391f, M.lace)
  }
  pivot(B, -0.076, -0.302, 0, -PI * 0.5, () =>
    print(B, 0, 0, 0.002, 0.192, 0.094, 'navels', false, 0xfde5b9),
  )
  for (let i = 0; i < 3; i++)
    jewel(B, 0.029 * (i % 2 ? 1 : -1), top + 0.006, 0.018 - 0.084 * i, 0.043, 0.04, 0xea8124, M.fruit, 9, 5)
  turned(
    B,
    -0.019,
    top - 0.008,
    0.107,
    [
      [0.034, 0],
      [0.034, 0.107],
      [0.03, 0.125],
      [0.014, 0.149],
      [0.014, 0.177],
      [0.017, 0.179],
      [0.017, 0.187],
      [0.002, 0.187],
    ],
    0x34432b,
    M.ceramic,
    10,
  )
  B.tube(-0.019, top + 0.179, 0.107, 0.016, 0.013, 0x85361d, M.copper, 9)
  B.tube(-0.019, top + 0.048, 0.107, 0.036, 0.047, C.ivory, M.paper, 10)
  bevel(B, 0.034, top + 0.081, 0.031, 0.059, 0.274, 0.068, 0.026, 0xdc9957, M.awning, { tilt: 0.201 })
  for (let i = 0; i < 4; i++)
    B.box(0.004, top + 0.111 + 0.025 * i, 0.034 + 0.006 * i, 0.007, 0.009, 0.037, 0x874220, M.wood)
  for (let i = 0; i < 5; i++) {
    const a = i * 2.31
    patch(
      B,
      2,
      4,
      (u, v) => {
        const x = -0.035 + 0.019 * sin(a) + (u - 0.5) * 0.041 * sin(v * PI)
        const y = top + 0.039 + 0.122 * v
        const z = -0.091 + 0.059 * v * v * cos(a) + 0.02 * sin(a)
        return [[x, y, z], [-0.38, 1 - v, 0.68], u * 0.046, v * 0.138]
      },
      i % 2 ? 0x57772e : 0x416131,
      M.leaf,
    )
  }
}
function drink(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0, -0.068],
      [0.027, -0.068],
      [0.031, -0.065],
      [0.041, 0.053],
      [0.044, 0.058],
      [0.04, 0.062],
    ],
    C.ivory,
    M.paper,
    20,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.033, -0.043],
      [0.039, 0.025],
      [0.035, 0.026],
    ],
    0x963129,
    M.awning,
    20,
  )
  turned(
    B,
    0,
    0,
    0,
    [
      [0.044, 0.051],
      [0.045, 0.055],
      [0.043, 0.06],
      [0.04, 0.069],
      [0.026, 0.069],
      [0.024, 0.063],
      [0.001, 0.063],
    ],
    0x342b25,
    M.ceramic,
    18,
  )
  B.box(0.003, 0.069, -0.034, 0.014, 0.001, 0.005, 0x13120e, M.rubber)
  print(B, 0, -0.008, 0.037, 0.043, 0.046, 'luna')
}
function satchel(B) {
  // Local origin follows the upper body at the spine.
  const canvas = 0x375155
  bevel(B, 0, 0.232, -0.218, 0.338, 0.409, 0.204, 0.06, canvas, M.awning, { plump: 0.012 })
  bevel(B, 0, 0.137, -0.317, 0.269, 0.149, 0.077, 0.027, 0x283739, M.awning)
  bevel(B, 0, 0.32, -0.31, 0.293, 0.159, 0.054, 0.023, 0x445c5f, M.awning, { coarse: true })
  for (let k of [-1, 1]) {
    const x = 0.091 * k
    B.box(x, 0.228, -0.36, 0.027, 0.126, 0.01, strap, M.wood)
    B.box(x, 0.236, -0.368, 0.037, 0.034, 0.007, C.brass, M.brass)
    B.box(x, 0.237, -0.372, 0.019, 0.021, 0.004, trim, M.wood)
    B.box(x, 0.163, -0.364, 0.019, 0.027, 0.004, C.warm, M.lace)
    const line = [
      [0.148, 0.133, -0.223],
      [0.166, 0.173, -0.082],
      [0.168, 0.217, 0.039],
      [0.161, 0.25, 0.097],
      [0.151, 0.274, 0.117],
      [0.138, 0.325, 0.131],
      [0.133, 0.372, 0.132],
      [0.131, 0.397, 0.128],
      [0.13, 0.424, 0.121],
      [0.128, 0.448, 0.109],
      [0.127, 0.465, 0.094],
      [0.125, 0.484, 0.071],
      [0.122, 0.497, 0.049],
      [0.119, 0.504, 0.033],
      [0.119, 0.508, 0.016],
      [0.117, 0.511, -0.004],
      [0.116, 0.509, -0.03],
      [0.116, 0.502, -0.055],
      [0.116, 0.489, -0.074],
      [0.117, 0.459, -0.114],
      [0.12, 0.439, -0.139],
      [0.126, 0.415, -0.176],
    ]
    // Padded webbing, flattened on both sides. Follow the changing
    // slope of the chest and carry each bound edge over the shoulder.
    const at = (s, j) => {
      const [x, y, z] = line[j],
        u = line[Math.max(0, j - 1)],
        v = line[Math.min(line.length - 1, j + 1)]
      const a = v[1] - u[1],
        b = v[2] - u[2],
        d = Math.hypot(a, b)
      const n = s * 2 * PI,
        r = Math.sin(n),
        h = Math.cos(n)
      const w = 0.022 * f(r),
        l = 0.009 * f(h)
      const normal = [r * 0.419, (-h * b) / d, (h * a) / d]
      const length = Math.hypot(...normal)
      return [
        [x * k + w, y - (l * b) / d, z + (l * a) / d],
        normal.map((x) => x / length),
        0.132 * s,
        j * 0.031,
      ]
    }
    const f = (x) => Math.sign(x) * Math.pow(Math.abs(x), 0.551)
    patch(B, 12, line.length - 1, (s, t, i, j) => at(s, j), 0x253735, M.awning)
    for (let edge of [-1, 1]) {
      const binding = line.map((p, j) => at(edge * 0.135, j)[0])
      pipe(B, binding, 0.0017, 0x85664a, M.wood, 5)
    }
    B.box(0.134 * k, 0.368, 0.141, 0.043, 0.076, 0.009, 0x815540, M.wood)
    B.box(0.134 * k, 0.368, 0.149, 0.047, 0.024, 0.007, C.brass, M.brass)
    B.box(0.134 * k, 0.37, 0.154, 0.031, 0.016, 0.003, 0x3f3028, M.wood)
    B.box(0.134 * k, 0.372, 0.156, 0.004, 0.013, 0.003, C.brass, M.brass)
  }
  pivot(B, 0, 0.344, -0.344, PI, () => print(B, 0, 0, 0, 0.061, 0.059, 'seal'))
  pipe(
    B,
    pathOf(11, (t) => [0.111 * (t - 0.5), 0.419 + 0.065 * sin(t * PI), -0.18]),
    0.008,
    trim,
    M.wood,
    6,
  )
}
function page(B, s, w, h, title, offset) {
  const [a, t, k, l] = prints[title]
  const leaf = (u, v) => {
    let d = u * w
    return [
      d * s,
      (v - 0.5) * h + 0.005 * u,
      offset - 0.036 * u + 0.007 * sin(u * PI) + 0.004 * sin(v * PI),
    ]
  }
  for (let i = 0; i < 6; i++) {
    const u = i / 6,
      v = (i + 1) / 6
    B.quad(leaf(u, 0), leaf(v, 0), leaf(v, 1), leaf(u, 1), 0xfffefa, M.sign, w / 6, h)
    const x = (a + k * (s > 0 ? u : 1 - u)) / 4096,
      y = (a + k * (s > 0 ? v : 1 - v)) / 4096
    const q = 1 - (t + l - 3) / 2048,
      b = 1 - (t + 3) / 2048
    remap(B, x, q, y, q, y, b, x, b)
  }
}
function newspaper(B) {
  // Two offset signatures. The inside spread has a different print.
  for (let s of [-1, 1]) {
    page(B, s, 0.209, 0.27, s === 1 ? 'daily' : 'menu', 0.002)
    page(B, s, 0.209, 0.271, s === 1 ? 'route' : 'daily', -0.001)
    B.box(0, 0, 0.001, 0.003, 0.271, 0.003, C.cream, M.paper)
    pipe(
      B,
      pathOf(8, (t) => [t * 0.211 * s, 0.135 + t * 0.005, 0.001 - 0.036 * t + 0.007 * sin(PI * t)]),
      0.0012,
      C.cream,
      M.paper,
      4,
    )
  }
}
function paperback(B) {
  for (let s of [-1, 1]) {
    const a = s * 0.336
    pivot(B, 0, 0, 0, a, () => {
      B.box(0.069 * s, 0, 0, 0.138, 0.205, 0.016, C.ivory, M.paper)
      B.box(0.069 * s, 0, 0.009, 0.146, 0.211, 0.004, 0x232721, M.wood)
      print(B, 0.07 * s, 0.002, 0.0117, 0.138, 0.207, s === 1 ? 'book7' : 'book3')
      for (let j = 0; j < 23; j++) {
        if (j === 3 || j === 15) continue
        let w = j < 3 ? 0.042 : 0.083 + 0.024 * sin(j * 3.1411 + 0.214)
        B.box(0.07 * s, 0.081 - 0.0073 * j, -0.0087, w, 0.0026, 0.001, 0x705a46, M.flat)
      }
      B.box(0.097 * s, -0.101, -0.002, 0.019, 0.041, 0.003, 0xa42821, M.paper)
    })
  }
  B.tube(0, -0.106, 0.003, 0.016, 0.212, 0x502a28, M.wood, 8)
}
function device(B) {
  bevel(B, 0, 0, 0, 0.079, 0.157, 0.014, 0.006, 0x1d1c1e, M.rubber)
  pivot(B, 0, 0, 0, PI, () => {
    B.box(0, 0, 0.009, 0.072, 0.147, 0.002, 0x16222a, M.ceramic)
    print(B, 0, 0.003, 0.011, 0.067, 0.12, 'route', true)
    B.box(0, -0.065, 0.011, 0.023, 0.002, 0.001, C.light, M.steel)
  })
  for (let j = 0; j < 2; j++) {
    jewel(B, 0.025 - 0.02 * j, 0.059, 0.007, 0.009, 0.009, 0x151922, M.ceramic, 8, 5)
    jewel(B, 0.025 - 0.02 * j, 0.059, 0.012, 0.005, 0.005, 0x293950, M.ceramic, 8, 4)
  }
  B.box(0.038, 0.041, 0, 0.003, 0.026, 0.008, C.copper, M.copper)
}
function ticket(B) {
  B.box(0, 0, 0, 0.174, 0.086, 0.004, C.ivory, M.paper)
  print(B, 0, 0, 0.0022, 0.171, 0.084, 'ticket')
  pivot(B, 0, 0, 0, PI, () => print(B, 0, 0, 0.0024, 0.171, 0.084, 'runner'))
}
export const models = { luggage, provisions, drink, satchel, newspaper, paperback, device, ticket }
export function belongings(stock) {
  for (let [prop, draw] of Object.entries(models)) {
    const g = stock('kit-' + prop, { live: true, cast: false, prop })
    draw(g)
  }
}
