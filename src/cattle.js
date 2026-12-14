// The animal is modelled in a standing pose in metres, facing local +Z.
// A second bone weight eases each bend into the adjoining muscle group.
import * as T from 'three'
import { Figure } from './figure.js'
import { smooth, clamp } from './land.js'
const tau = 2 * Math.PI
const white = 0xfff9e4,
  ink = 0x221915,
  hide = 0xe1aa90,
  nose = 0xc88675,
  ivory = 0xf3e3c6,
  hoof = 0x453931
const signs = [-1, 1]
import { earRoot, limbs } from './range.js'
function anatomy(b, level) {
  let mid = level > 0,
    close = level === 2,
    n = [8, 13, 22][level]
  function ellipse(x, y, z, w, h, d, c, m = 0, segments = mid ? 9 : 6) {
    b.ellipse(x, y, z, w, h, d, c, m, segments)
  }
  b.rest(0, 0, 0, Math.PI / 2)
  // The spine runs nearly level from the loin to the shoulder. There is
  // a ridge at the withers, a broad ribcage, and a tuck behind the ribs.
  let body = [
    [-1.038, 0.041, 0.057, -1.153],
    [-1.016, 0.136, 0.179, -1.14],
    [-0.938, 0.296, 0.317, -1.132],
    [-0.821, 0.373, 0.393, -1.087],
    [-0.694, 0.382, 0.418, -1.051],
    [-0.548, 0.356, 0.422, -1.028],
    [-0.402, 0.344, 0.433, -1.007],
    [-0.236, 0.378, 0.461, -0.984],
    [-0.044, 0.406, 0.487, -0.976],
    [0.132, 0.392, 0.487, -0.98],
    [0.304, 0.349, 0.463, -1.003],
    [0.469, 0.323, 0.46, -1.033],
    [0.571, 0.33, 0.446, -1.049],
    [0.717, 0.286, 0.399, -1.028],
    [0.824, 0.233, 0.303, -1.01],
    [0.912, 0.146, 0.182, -1.027],
    [0.936, 0.017, 0.041, -1.061],
  ]
  b.shell(level ? body : body.filter((_, i) => i % 2 === 0), white, 1, n, (x, y, z, a, j, c, s) => {
    const ridge = Math.pow(Math.max(0, -c), 14)
    z -= 0.034 * ridge
    x *= 1 - 0.223 * Math.pow(Math.max(0, -c), 3)
    if (close) z += 0.004 * Math.sin(25 * a + 2 * y)
    return [x, y, z]
  })
  b.rest()
  if (mid) {
    ellipse(0, 0.634, -0.625, 0.211, 0.19, 0.298, 0xdeb195, 7, n)
    for (let s of signs)
      for (let j of signs)
        ellipse(s * 0.087, 0.443, -0.636 + j * 0.118, 0.026, 0.075, 0.029, 0xc48d75, 7, 6)
    // Vertebral ridge and the tail root
    ellipse(0, 1.392, -0.859, 0.092, 0.072, 0.127, white, 1, 10)
  }
  b.joint = 1
  b.rest(0, 0, 0, Math.PI / 2)
  b.shell(
    [
      [0.264, 0.106, 0.099, -1.133],
      [0.381, 0.238, 0.292, -1.13],
      [0.568, 0.298, 0.386, -1.141],
      [0.724, 0.278, 0.389, -1.159],
      [0.864, 0.219, 0.349, -1.207],
      [1.002, 0.172, 0.283, -1.293],
      [1.118, 0.151, 0.226, -1.354],
      [1.213, 0.102, 0.161, -1.391],
      [1.267, 0.03, 0.039, -1.427],
    ],
    white,
    1,
    n,
    (x, y, z, a, j, c, s) => {
      if (c > 0.08 && y > 0.7 && y < 1.1) z += 0.1 * Math.exp(-x * x * 465)
      return [x, y, z]
    },
  )
  b.rest()
  if (close) {
    for (let k = 0; k < 7; k++) {
      const z = 0.774 + 0.041 * k
      const y = 1.169 + (z - 0.76) * 0.5
      for (let s of signs) {
        const a = s * (0.216 - 0.226 * (z - 0.77))
        b.beam([a * 0.51, y - 0.192, z + 0.062], [a * 0.933, y + 0.029, z], 0.005, 0.014, white, 1)
      }
    }
  }
  b.joint = 2
  b.shell(
    [
      [1.025, 0.037, 0.038, 1.48],
      [1.071, 0.114, 0.109, 1.475],
      [1.125, 0.112, 0.146, 1.446],
      [1.196, 0.107, 0.17, 1.39],
      [1.264, 0.116, 0.209, 1.338],
      [1.318, 0.132, 0.221, 1.286],
      [1.384, 0.143, 0.222, 1.263],
      [1.451, 0.168, 0.208, 1.244],
      [1.514, 0.159, 0.175, 1.219],
      [1.571, 0.137, 0.146, 1.188],
      [1.631, 0.123, 0.122, 1.157],
      [1.663, 0.046, 0.044, 1.164],
      [1.668, 0.003, 0.003, 1.164],
    ],
    white,
    2,
    n,
    (x, y, z, a, j, c, s) => {
      if (y < 1.49 && y > 1.16) x *= 1 - 0.216 * Math.max(0, c)
      return [x, y, z]
    },
  )
  // The soft nose and lower jaw hang just below the coat.
  ellipse(0, 1.103, 1.526, 0.131, 0.093, 0.098, nose, 3, n)
  ellipse(0, 1.044, 1.484, 0.113, 0.052, 0.122, 0xb8796d, 3, n)
  for (const s of signs) {
    b.rest(s * 0.132, 1.449, 1.323, 0, s * 1.093, 0.103 * s)
    ellipse(0, 0.006, 0, 0.06, 0.042, 0.034, 0x362216, 4, n)
    ellipse(0, -0.002, 0.012, 0.045, 0.029, 0.027, 0x100e0b, 5, n)
    if (mid) {
      ellipse(0, -0.004, 0.019, 0.028, 0.022, 0.023, 0x25190c, 5, 10)
      ellipse(0, -0.002, 0.024, 0.022, 0.012, 0.02, 0x120d0c, 5, 10)
      ellipse(-0.012, 0.008, 0.042, 0.004, 0.004, 0.003, ivory, 5, 6)
      b.rest(s * 0.113, 1.474, 1.32, 0.04, s * 1.17, 0.119 * s)
      ellipse(0, 0.009, 0, 0.072, 0.024, 0.046, white, 2, 10)
      b.rest(s * 0.068, 1.118, 1.59, 0.161, 0.376 * s, 0.44 * s)
      ellipse(0, 0, 0.008, 0.038, 0.024, 0.017, 0x8e4b3e, 3, 10)
      ellipse(0, 0, 0.012, 0.029, 0.014, 0.017, ink, 4, 10)
      b.rest()
      b.beam([0.0, 1.058, 1.618], [s * 0.084, 1.047, 1.596], 0.004, 0.006, 0x4b211e)
      b.beam([s * 0.084, 1.047, 1.596], [s * 0.126, 1.073, 1.511], 0.005, 0.005, 0x4b211e)
    }
    b.joint = s < 0 ? 3 : 4
    b.rest(...earRoot(s), 0, s * 0.207, -s * 1.281)
    b.shell(
      [
        [0, 0.028, 0.029],
        [0.051, 0.06, 0.056],
        [0.134, 0.069, 0.052],
        [0.189, 0.05, 0.04],
        [0.24, 0.008, 0.006],
      ],
      white,
      6,
      mid ? 10 : 6,
    )
    if (mid) {
      ellipse(0, 0.124, 0.039, 0.048, 0.107, 0.019, 0xc18075, 7, 10)
      b.box(s * 0.064, 0.16, 0.022, 0.077, 0.065, 0.009, 0xe6b02d)
      b.box(s * 0.103, 0.16, 0.022, 0.069, 0.088, 0.009, 0xe6b02d)
      if (close)
        for (let i of [0, 1, 2]) b.box(s * 0.11, 0.138 + i * 0.019, 0.028, 0.023, 0.011, 0.002, 0x463026)
      ellipse(s * 0.042, 0.161, 0.032, 0.013, 0.013, 0.011, 0x5e4a31, 0, 7)
    }
    b.joint = 2
    b.rest()
  }
  if (close) {
    // Tousled forelock
    for (let i = 0; i < 65; i++) {
      const x = 0.102 * Math.sin(153.26 * i),
        z = 1.161 + 0.068 * Math.sin(27.186 * i)
      const l = 0.044 + 0.061 * (0.5 + 0.5 * Math.cos(i * 73.29))
      b.beam([x * 0.912, 1.601, z], [x + 0.019, 1.616 + l * 0.68, z + l], 0.004, 0.006, white, 2, 4)
    }
  }
  // Bony and flexible portions of the tail followed by the brush.
  b.joint = 5
  b.shell(
    [
      [0.73, 0.019, 0.019, -1.12],
      [0.98, 0.023, 0.027, -1.085],
      [1.217, 0.023, 0.039, -1.032],
      [1.406, 0.043, 0.057, -0.95],
      [1.46, 0.045, 0.061, -0.87],
    ],
    white,
    1,
    mid ? 9 : 5,
  )
  b.joint = 6
  b.shell(
    [
      [0.197, 0.003, 0.003, -1.148],
      [0.306, 0.036, 0.051, -1.164],
      [0.399, 0.03, 0.035, -1.128],
      [0.533, 0.019, 0.022, -1.123],
      [0.747, 0.021, 0.021, -1.12],
    ],
    0x3c2b21,
    8,
    mid ? 10 : 5,
  )
  if (close)
    for (let k = 0; k < 26; k++) {
      const a = (k * tau) / 26
      b.beam(
        [0.017 * Math.cos(a), 0.478, -1.143 + 0.019 * Math.sin(a)],
        [0.055 * Math.cos(a), 0.156 + 0.086 * Math.sin(17 * a), -1.181 + 0.059 * Math.sin(a)],
        0.004,
        0.008,
        0x432f23,
        8,
        4,
      )
    }
  for (let k = 0; k < 4; k++) {
    b.joint = 7 + 2 * k
    const s = k % 2 ? 1 : -1
    const front = k < 2
    const [hip, knee, heel] = limbs(k)
    const x = hip[0],
      h = heel[0]
    const top = front
      ? [
          [0.424, 0.056, 0.062, 0.577, knee[0]],
          [0.48, 0.066, 0.077, 0.574, knee[0]],
          [0.555, 0.073, 0.086, 0.562, x],
          [0.711, 0.085, 0.139, 0.543, x],
          [0.81, 0.103, 0.162, 0.536, x],
          [0.932, 0.128, 0.191, 0.581, x],
          [1.117, 0.126, 0.183, 0.589, x * 0.969],
          [1.272, 0.096, 0.122, 0.552, x * 0.833],
          [1.347, 0.011, 0.056, 0.549, x * 0.757],
        ]
      : [
          [0.399, 0.053, 0.061, -0.847, knee[0]],
          [0.472, 0.066, 0.092, -0.872, knee[0]],
          [0.544, 0.069, 0.119, -0.829, x],
          [0.646, 0.087, 0.181, -0.75, x],
          [0.754, 0.108, 0.239, -0.718, x],
          [0.907, 0.139, 0.251, -0.701, x],
          [1.104, 0.149, 0.241, -0.712, x * 0.967],
          [1.269, 0.139, 0.216, -0.739, x * 0.89],
          [1.392, 0.082, 0.141, -0.764, x * 0.765],
          [1.424, 0.026, 0.057, -0.756, x * 0.71],
        ]
    b.shell(top, white, 1, mid ? n - 2 : 6)
    const z = heel[2],
      w = front ? 1 : -1
    b.joint++
    b.shell(
      [
        [0.068, 0.059, 0.063, z, h],
        [0.105, 0.054, 0.053, z - 0.024, h],
        [0.155, 0.055, 0.054, z - 0.046, h],
        [0.192, 0.044, 0.046, z - 0.043, h],
        [0.31, 0.043, 0.049, knee[2] + 0.011, knee[0]],
        [0.411, 0.048, 0.053, knee[2], knee[0]],
        [0.469, 0.061, 0.067, knee[2], knee[0]],
        [0.512, 0.047, 0.056, knee[2], knee[0]],
      ],
      white,
      1,
      mid ? 11 : 6,
    )
    if (mid) {
      for (let t of signs) {
        b.shell(
          [
            [0.0, 0.028, 0.085, z + 0.031, h + t * 0.033],
            [0.015, 0.033, 0.098, z + 0.031, h + t * 0.033],
            [0.071, 0.029, 0.075, z + 0.019, h + t * 0.033],
            [0.095, 0.023, 0.056, z + 0.006, h + t * 0.031],
          ],
          hoof,
          9,
          level > 1 ? 12 : 7,
        )
        ellipse(h + t * 0.024, 0.126, z - 0.087, 0.014, 0.022, 0.01, hoof, 9, 6)
      }
    } else ellipse(h, 0.049, z + 0.028, 0.068, 0.054, 0.119, hoof, 9, 6)
  }
}
export function bovine(level) {
  const b = new Figure(level)
  anatomy(b, level)
  const g = b.finish()
  const weights = []
  for (let k = 0; k < b.nodes.length; k++) {
    const id = b.nodes[k],
      z = b.pos[k * 3 + 2],
      y = b.pos[k * 3 + 1]
    if (id === 1) weights.push(0, 1 - smooth(0.431, 0.913, z))
    else if (id === 2) weights.push(1, 0.61 * (1 - smooth(1.097, 1.26, z)))
    else if (id === 5) weights.push(0, smooth(1.295, 1.437, y))
    else if (id === 6) weights.push(5, smooth(0.61, 0.761, y))
    else if (id >= 7 && id % 2) weights.push(0, smooth(0.798, 1.22, y))
    else if (id >= 7) weights.push(id - 1, smooth(0.389, 0.515, y))
    else weights.push(0, 0)
  }
  g.setAttribute('secondary', new T.Float32BufferAttribute(weights, 2))
  return g
}
