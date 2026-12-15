import { place, tar, zinc, stone, tan } from './shell.js'
import { panel, garden } from './doors.js'
const { sin, cos, abs, PI, min, max } = Math
const side = [-1, 1]
const amber = 0xffd488,
  lemon = 0xffdd96,
  pewter = 0x929287,
  iron = 0x323934
const linen = 0xefe5ce,
  white = 0xfaf3e5,
  teak = 0x925e36,
  bronze = 0x93764b
const russet = 0x94291d,
  black = 0x1b2122,
  red = 0xbb301e,
  ochre = 0xb07b29
const glass = 0x2a464a,
  pine = 0x1d4645,
  blue = 0x315763
const ink = [0x194845, 0x2c4c61, 0x893522, 0x284e44, 0x84322b, 0x87314a]
function standard(B, o, fine) {
  const h = o.height,
    little = o.kind === 'lantern',
    col = little ? pine : 0x494b4b
  if (!fine) {
    B.tube(0, -0.311, 0, 0.111, h + 0.319, col, 14, 6, 0.074)
    B.tube(0, -0.127, 0, 0.167, 0.782, col, 14, 6, 0.148)
    if (little) {
      B.tube(0, h - 0.299, 0, 0.148, 0.563, amber, 68, 6, 0.217)
      B.tube(0, h + 0.248, 0, 0.267, 0.22, col, 14, 6, 0.026)
      B.tube(0, h - 0.337, 0, 0.188, 0.078, zinc, 14, 6)
    } else {
      B.beam([0, h - 0.469, 0], [0, h + 0.17, 0.746], 0.116, col, 14)
      B.beam([0, h + 0.17, 0.746], [0, h + 0.251, 1.847], 0.11, col, 14)
      B.box(0, h + 0.152, 1.956, 0.459, 0.198, 0.846, tar, 14)
      B.box(0, h + 0.024, 1.994, 0.388, 0.087, 0.71, lemon, 68)
      B.box(0, h - 1.719, 0, 0.219, 0.463, 0.244, zinc, 14)
    }
    B.column(0, h * 0.46, 0, 0.122, h + 0.627)
    if (o.banner) {
      const sign = ink[o.seed % ink.length]
      B.box(0, h - 2.228, -0.566, 0.031, 1.531, 0.791, sign, 182)
      for (let s of side) B.box(0, h - 2.228 + s * 0.763, -0.479, 0.071, 0.063, 1.102, zinc, 14)
    }
    return
  }
  B.box(0, 0.071, 0, 0.423, 0.142, 0.423, stone, 61)
  B.tube(0, 0.579, 0, 0.153, 0.168, col, 14, 8, 0.114)
  B.tube(0, 0.72, 0, 0.117, 0.043, bronze, 14, 8)
  B.tube(0, 0.139, 0, 0.19, 0.14, col, 14, 8, 0.161)
  if (little) {
    B.tube(0, h + 0.434, 0, 0.064, 0.131, bronze, 14, 6, 0.041)
    for (let j = 0; j < 6; j++) {
      const x = sin((j * PI) / 3),
        z = cos((j * PI) / 3)
      B.beam([0.162 * x, h - 0.34, 0.162 * z], [0.231 * x, h + 0.261, 0.231 * z], 0.026, tar, 14)
    }
  } else {
    B.beam([0, h - 0.856, 0.029], [0, h + 0.214, 1.397], 0.043, zinc, 14)
    B.box(0, h - 0.061, 1.962, 0.246, 0.075, 0.644, 0xffecd1, 68)
    B.box(0, h - 1.734, 0.131, 0.143, 0.179, 0.031, black, 14)
    if (!o.banner && o.seed % 4 === 2) {
      B.box(0, 1.834, 0.126, 0.39, 0.639, 0.15, pine, 14)
      B.box(0, 1.949, 0.216, 0.289, 0.189, 0.061, 0x734a28)
      panel(B, 0, 1.949, 0.249, 0.249, 0.174, pine, 563)
      for (let i = 0; i < 4; i++)
        B.box(0, 1.813 - i * 0.055, 0.219, 0.232 + 0.029 * cos(i), 0.021, 0.061, linen)
    }
  }
  if (o.banner) {
    const y = h - 2.034
    for (let s of side) {
      const face = s * 0.024
      const a = [face, y - 0.547, -0.562 + s * 0.349],
        b = [face, y - 0.547, -0.562 - s * 0.349]
      const c = [face, y - 0.026, -0.562 - s * 0.349],
        d = [face, y - 0.026, -0.562 + s * 0.349]
      B.quad(a, b, c, d, ink[o.seed % 6], 512 + (o.seed % 16))
      for (let k = 0; k < 3; k++) {
        const w = 0.302 - 0.051 * k
        const tone = [0xe8b049, linen, 0xdc7b39][k]
        B.beam([face, y + 0.367 - k * 0.11, -0.562 - w], [face, y + 0.176 - k * 0.11, -0.562], 0.069, tone)
        B.beam([face, y + 0.176 - k * 0.11, -0.562], [face, y + 0.367 - k * 0.11, -0.562 + w], 0.069, tone)
      }
    }
  }
}
function octagon(B, z, r, tone) {
  const y = 2.416
  function face(i) {
    const phase = (i + 0.5) * PI * 0.25
    return [sin(phase) * r, y + cos(phase) * r, z]
  }
  for (let j = 0; j < 4; j++) {
    const p = [0, y, z]
    B.quad(p, face(2 * j + 2), face(2 * j + 1), face(2 * j), tone, 14)
  }
}
function stop(B, o, fine) {
  B.a = o.b
  B.b = -o.a
  if (!fine) {
    B.box(0, 1.122, 0, 0.071, 3.001, 0.072, zinc, 14)
    B.column(0, 1.348, 0, 0.096, 2.927)
    octagon(B, 0.047, 0.452, zinc)
    octagon(B, 0.07, 0.448, white)
    octagon(B, 0.084, 0.426, red)
    panel(B, 0, 2.416, 0.096, 0.716, 0.301, red, 560)
    B.box(0, 2.992, 0.05, 0.976, 0.184, 0.066, pine, 14)
    panel(B, 0, 2.992, 0.096, 0.943, 0.173, pine, 512 + (o.seed % 16))
    return
  }
  B.tube(0, -0.021, 0, 0.136, 0.221, zinc, 14, 7)
  for (let i = 0; i < 10; i++) B.box(0, 0.23 + 0.157 * i, 0.039, 0.027, 0.045, 0.013, black)
  for (let s of side) {
    B.box(0, 2.416 + s * 0.235, 0.097, 0.031, 0.039, 0.027, zinc, 14)
    B.box(0, 2.416 + s * 0.235, -0.058, 0.159, 0.082, 0.053, zinc, 14)
  }
}
function hydrant(B, o, fine) {
  const col = o.seed & 1 ? red : ochre
  if (fine) {
    for (const y of [0.12, 0.733]) B.tube(0, y, 0, 0.162, 0.055, iron, 14, 8)
    for (const s of side) {
      B.box(s * 0.205, 0.591, 0, 0.047, 0.171, 0.157, iron, 14)
      B.box(s * 0.243, 0.591, 0, 0.059, 0.078, 0.074, bronze, 14)
    }
    B.tube(0, 0.891, 0, 0.061, 0.067, zinc, 14, 6)
    return
  }
  B.tube(0, -0.128, 0, 0.121, 0.887, col, 14, 8)
  B.tube(0, 0.745, 0, 0.159, 0.173, col, 14, 8, 0.061)
  B.box(0, 0.592, 0, 0.438, 0.141, 0.133, col, 14)
  B.box(0, 0.473, 0.129, 0.133, 0.133, 0.165, bronze, 14)
  B.column(0, 0.417, 0, 0.187, 1.031)
}
export function bench(B, fine, w = 1.657) {
  if (!fine) {
    for (let x of side) {
      B.box(x * w * 0.404, 0.172, 0, 0.084, 0.611, 0.469, iron, 14)
      B.beam([x * w * 0.404, 0.183, -0.143], [x * w * 0.404, 0.952, -0.354], 0.078, iron, 14)
    }
    for (let j = 0; j < 4; j++) B.box(0, 0.474, 0.195 - j * 0.136, w, 0.063, 0.126, teak, 51)
    for (let j = 0; j < 3; j++) B.box(0, 0.643 + j * 0.126, -0.256 - j * 0.034, w, 0.102, 0.084, tan, 51)
    B.block(0, 0.328, 0, w, 0.892, 0.528)
    return
  }
  for (let x of side) {
    const u = x * w * 0.404
    B.beam([u, 0.494, 0.179], [u, 0.681, 0.168], 0.042, iron, 14)
    B.beam([u, 0.688, 0.183], [u, 0.688, -0.269], 0.053, iron, 14)
    B.box(u, 0.028, 0, 0.156, 0.116, 0.566, iron, 14)
    for (let k = 0; k < 3; k++)
      B.box(u, 0.647 + k * 0.124, -0.204 - k * 0.034, 0.036, 0.036, 0.019, bronze, 14)
  }
}
function news(B, o, fine, box) {
  const col = box ? (o.seed & 128 ? blue : russet) : ink[o.seed % ink.length]
  if (!fine) {
    if (box) {
      B.box(0, 0.598, 0, 0.611, 1.462, 0.469, col, 14)
      B.box(0, 1.387, 0, 0.682, 0.194, 0.55, col, 14)
      B.box(0, 1.173, 0.252, 0.411, 0.107, 0.131, black, 14)
      panel(B, 0, 0.732, 0.253, 0.379, 0.191, col, o.seed & 32 ? 561 : 562)
      B.block(0, 0.671, 0, 0.639, 1.551, 0.523)
    } else {
      for (let s of side) B.box(s * 0.469, 1.112, 0, 0.073, 2.579, 0.163, zinc, 14)
      B.box(0, 1.514, 0, 1.036, 1.613, 0.219, col, 14)
      B.box(0, 1.51, 0.132, 0.941, 1.463, 0.062, linen, 54)
      B.box(0, 2.337, 0, 1.083, 0.119, 0.262, zinc, 14)
      panel(B, 0, 2.071, 0.177, 0.836, 0.238, col, 512 + (o.seed % 16))
      panel(B, 0, 1.476, 0.176, 0.423, 0.794, col, 600 + (o.seed % 112))
      panel(B, -0.334, 1.476, 0.177, 0.187, 0.629, col, 600 + ((o.seed + 4) % 112))
      panel(B, 0.334, 1.476, 0.177, 0.187, 0.629, col, 600 + ((o.seed + 12) % 112))
      B.block(0, 1.353, 0, 1.09, 2.016, 0.243)
    }
    return
  }
  if (box) {
    B.box(0, 1.256, 0.289, 0.464, 0.052, 0.176, col, 14)
    for (let s of side) {
      B.box(s * 0.302, 0.609, 0.227, 0.034, 1.273, 0.051, zinc, 14)
      B.box(s * 0.215, 0.393, 0.246, 0.037, 0.592, 0.046, iron, 14)
    }
    B.box(0, 0.062, 0.237, 0.453, 0.032, 0.044, iron, 14)
    B.box(0, 0.227, 0.263, 0.111, 0.143, 0.047, zinc, 14)
  } else {
    for (let i = 0; i < 3; i++) {
      const k = 3 + ((o.seed >> i) & 1)
      B.box(-0.412 + 0.026 * k, 0.986 - 0.059 * i, 0.194, 0.041 * k, 0.031, 0.029, col)
      B.box(0.104, 0.986 - 0.059 * i, 0.194, 0.436 + 0.041 * cos(i), 0.036, 0.027, col)
    }
    B.box(0, 1.896, 0.195, 0.813, 0.028, 0.036, rustTone, 14)
    B.box(0, 2.253, 0.168, 0.805, 0.027, 0.029, lemon, 68)
  }
}
const rustTone = 0xba7833
function utilities(B, o, fine) {
  const coal = ink[o.seed % 6]
  if (!fine) {
    B.tube(0, -0.164, 0, 0.254, 0.996, coal, 14, 9, 0.282)
    B.tube(0, 0.832, 0, 0.302, 0.062, zinc, 14, 9)
    B.tube(0, 0.898, 0, 0.231, 0.001, black, 14, 9)
    B.column(0, 0.379, 0, 0.29, 1.021)
  } else {
    for (let i = 0; i < 11; i++) {
      const s = (i * 2 * PI) / 11
      B.beam(
        [cos(s) * 0.251, 0.024, sin(s) * 0.251],
        [cos(s) * 0.279, 0.804, sin(s) * 0.279],
        0.033,
        zinc,
        14,
      )
    }
    for (let s of side) B.box(0.273 * s, 0.895, 0, 0.054, 0.228, 0.132, tar, 14)
    B.tube(0, 0.987, 0, 0.31, 0.084, coal, 14, 9, 0.166)
  }
}
function grate(B, x, y, z, n = 8) {
  B.box(x, y, z, 0.961, 0.054, 0.966, iron, 14)
  for (let j = 0; j < n; j++) {
    B.box(x - 0.436 + (j * 0.871) / (n - 1), y + 0.029, z, 0.037, 0.025, 0.867, zinc, 14)
  }
  for (let t of side) B.box(x, y + 0.043, z + t * 0.21, 0.873, 0.021, 0.031, black, 14)
}
// Bent tube cycle staples. Each curve has short independent chords
// so the specular highlight moves round the shoulder.
function rack(B, fine) {
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.617
    if (!fine) {
      for (let s of side) B.box(x, 0.291, s * 0.211, 0.061, 0.811, 0.068, iron, 14)
      B.box(x, 0.689, 0, 0.077, 0.066, 0.423, iron, 14)
    } else {
      for (let s of side) B.tube(x, 0.003, s * 0.211, 0.082, 0.085, zinc, 14, 7)
      let end = [x, 0.634, 0.209]
      for (let k = 1; k <= 7; k++) {
        const a = (k / 7) * PI,
          q = [x, 0.634 + 0.191 * sin(a), 0.209 * cos(a)]
        B.beam(end, q, 0.059, zinc, 14)
        end = q
      }
    }
  }
  if (!fine) B.block(0, 0.351, 0, 1.394, 0.884, 0.481)
}
export function fixture(B, o, fine) {
  place(B, o)
  switch (o.kind) {
    case 'lantern':
    case 'arm':
      return standard(B, o, fine)
    case 'stop':
      return stop(B, o, fine)
    case 'hydrant':
      return hydrant(B, o, fine)
    case 'bench':
      return bench(B, fine)
    case 'bill':
    case 'post':
      return news(B, o, fine, o.kind === 'post')
    case 'bin':
      return utilities(B, o, fine)
    case 'grid':
      if (fine) grate(B, 0, 0.013, 0)
      return
    case 'rack':
      return rack(B, fine)
    case 'trough':
      if (fine) {
        garden(B, o.seed, 0, 0.568, 0, 1.367, 1)
        B.box(0, 0.506, 0, 1.455, 0.026, 0.502, 0x342719, 8)
      } else {
        B.box(0, 0.167, 0, 1.521, 0.673, 0.482, 0xa79883, 61)
        B.box(0, 0.476, 0, 1.609, 0.051, 0.563, 0xbfb8a4, 58)
        B.block(0, 0.186, 0, 1.565, 0.662, 0.519)
      }
  }
}
