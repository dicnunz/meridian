import { enamelBoard } from './downtown/composing.js'
import { plantBorders } from './streetGarden.js'
import { Batch } from './batch.js'
import { rng } from './land.js'
import { steps, enamel } from './podium.js'
import { propNames } from './packed.js'

const signs = [-1, 1]
const brass = 0xbf9b58,
  iron = 0x263337,
  chalk = 0xf0e7d4,
  clay = 0x995737
const maple = 0xb28150,
  oak = 0x724833,
  ash = 0xa9977e,
  sand = 0xc8b898,
  leaf = 0x4f653d
const ink = [0x4d6960, 0xa56344, 0xdbac71, 0x5e4651, 0xaa9365, 0xa14e2e, 0x34546f, 0x382f2b]
const angle = Math.PI / 2

// The front of a picture is the local +Z side. The right edge follows
// the frame round the room so lettering is readable from either aisle.
function frame(B, x, y, z, w, h, a, art, mat = iron, thickness = 0.078) {
  const co = Math.cos(a),
    si = Math.sin(a)
  const horizontal = Math.abs(co) > 0.99
  B.box(x, y, z, horizontal ? w + 0.126 : thickness, h + 0.132, horizontal ? thickness : w + 0.126, mat, 14)
  if (art?.genre) {
    const d = thickness * 0.5 + 0.012
    enamelBoard(
      B,
      art,
      x + si * d,
      y,
      z + co * d,
      w,
      h,
      a,
      enamel[art.genre === 'gallery' ? 0 : art.genre === 'print' ? 1 : art.genre === 'florist' ? 2 : 3],
    )
    return
  }
  const p = (u, v) => [
    x + u * co + si * (thickness * 0.5 + 0.012),
    y + v,
    z - u * si + co * (thickness * 0.5 + 0.012),
  ]
  B.quad(p(-w * 0.5, -h * 0.5), p(w * 0.5, -h * 0.5), p(w * 0.5, h * 0.5), p(-w * 0.5, h * 0.5), chalk, art)
}
function fitout(d, bottom) {
  const B = new Batch(true),
    details = [],
    props = []
  B.origin(d.a, bottom, d.b)
  function furniture(id, u, y, v, w, h, depth, yaw = 0, c = 0xffffff) {
    details.push({ id, u, y, v, w, h, d: depth, yaw, c })
  }
  function place(key, u, y, v, a = 0, s = 1) {
    const id = propNames.indexOf(key)
    if (id < 0) throw Error('Unknown article ' + key)
    props.push({ x: d.a + u, y: bottom + y, z: d.b + v, id, a, s })
  }
  const plant = (x, y, z, h, a) => furniture(12, x, y, z, h * 0.78, h, h * 0.739, a)
  function solid(x, y, z, w, h, l, c, m = 0) {
    B.box(x, y, z, w, h, l, c, m)
    B.block(x, y, z, w, h, l)
  }
  function build() {
    const g = B.build()
    g.userData.fittings = details
    g.userData.displays = props
    return g
  }
  return { d, B, furniture, place, plant, solid, build, r: rng(20993 + d.key) }
}
function lobby(k) {
  const { B, d, plant } = k
  const { w, width, depth, kind, clear, side } = d
  const col = enamel[kind],
    wood = kind === 3 ? maple : kind === 1 ? oak : ash
  steps(B, d)
  plantBorders(k)
  const floor = [0xcfc9ba, 0xa07956, 0xa5ada6, 0xceac86][kind]
  B.box(0, -0.043, 0, w - 0.426, 0.097, depth * 2 - 0.395, floor, [61, 50, 48, 51][kind])
  for (let s of signs) {
    B.box(s * (width - 0.278), 0.137, 0, 0.12, 0.269, 2 * depth - 0.378, wood, 52)
    B.box(s * (width - 0.31), clear - 0.223, 0, 0.239, 0.381, 2 * depth - 0.36, col, 14)
    B.box(s * (width - 0.433), clear - 0.213, 0, 0.017, 0.081, 2 * depth - 0.41, chalk, 91)
    B.box(s * 1.731, 0.011, 0, 0.043, 0.008, depth * 2 - 0.396, brass, 14)
    B.box(s * 1.749, clear - 0.199, 0, 0.214, 0.33, 2 * depth - 0.319, wood, 52)
    B.box(s * 1.749, clear - 0.381, 0, 0.077, 0.042, 2 * depth - 0.508, chalk, 91)
    for (let t of signs) {
      const p = s * depth
      B.box(t * 1.498, 1.618, p, 0.147, 3.24, 0.327, iron, 14)
      B.box(t * 1.479, 1.618, p + 0.191 * s, 0.066, 3.23, 0.071, brass, 14)
      B.box(t * 2.694, clear - 0.651, p + 0.37 * s, 0.073, 1.354, 0.074, brass, 14)
      plant(t * (width - 1.413), 0.009, s * (depth - 1.421), 1.868, s * t * 1.9)
      B.block(t * (width - 1.413), 0.368, s * (depth - 1.421), 0.83, 0.773, 0.83)
    }
    // Dark fins between the seating bays give the end walls depth.
    for (let face of signs) {
      const edge = width - 0.578
      const a = edge * face,
        mid = depth * 0.631 * s,
        w = depth * 0.513
      B.box(a, 1.989, mid, 0.134, 3.769, w, col, 14)
      B.block(a, 1.989, mid, 0.178, 3.801, w)
      for (let j = -12; j <= 12; j++) {
        B.box(a - face * 0.107, 1.989, mid + (j * w) / 25, 0.079, 3.766, 0.092, wood, 52)
      }
      const label = kind === 3 ? 166 : kind === 1 ? 167 : d.tenant
      frame(B, a - face * 0.177, 2.034, mid, Math.min(w * 0.829, 4.234), 0.947, -angle * face, label, brass)
      B.box(a - face * 0.183, 3.701, mid, 0.149, 0.053, w * 0.938, chalk, 91)
    }
    const y = clear - 0.44
    // A projecting enamel board on each side of the arcade.
    frame(B, 0, y + 0.36, s * (depth + 2.932), 5.284, 1.261, s > 0 ? 0 : Math.PI, d.tenant, brass, 0.163)
    frame(B, 0, y - 0.162, s * (depth - 0.288), 2.619, 0.636, s > 0 ? Math.PI : 0, 165, col, 0.111)
    B.box(0, 0.018, s * (depth - 1.087), 3.035, 0.024, 1.526, col, 54)
    for (let j = -4; j <= 4; j++)
      B.box(0, 0.031, s * (depth - 1.087 + j * 0.146), 2.92, 0.006, 0.023, 0x978d68, 14)
  }
  for (let row = -2; row <= 2; row++) {
    const z = row * 4.98
    if (Math.abs(z) > depth - 1.13) continue
    B.box(0, clear - 0.106, z, w - 0.526, 0.192, 0.163, wood, 50)
    for (let q of signs) {
      const u = q * width * 0.453
      B.tube(u, clear - 0.417, z, 0.022, 0.282, iron, 14, 6)
      B.tube(u, clear - 0.672, z, 0.451, 0.291, col, 14, 16, 0.113)
      B.tube(u, clear - 0.689, z, 0.382, 0.028, chalk, 91, 16)
      for (let j of signs) {
        const v = u + j * 1.556
        B.tube(v, clear - 0.264, z, 0.117, 0.182, iron, 14, 10, 0.093)
        B.tube(v, clear - 0.275, z, 0.099, 0.019, chalk, 91, 10)
      }
    }
  }
  // There is no shaft inside the usable floor. A glazed car runs on an
  // external track behind these two metal landing doors.
  if (d.lift) {
    const x = (width - 1.495) * side
    B.box(x + 0.713 * side, 1.642, 0, 1.476, 3.266, 4.783, col, 14)
    B.block(x + 0.697 * side, 1.632, 0, 1.523, 3.312, 4.79)
    for (let q of signs) {
      B.box(x - side * 0.06, 1.402, 1.763 * q, 0.157, 2.8, 0.184, brass, 14)
      B.box(x - side * 0.093, 1.388, q * 0.844, 0.072, 2.78, 1.67, 0x697578, 14)
      B.box(x - side * 0.142, 1.392, 0.701 * q, 0.024, 2.615, 0.033, brass, 14)
      B.box(x - side * 0.142, 0.22, 0.848 * q, 0.024, 0.138, 1.659, iron, 14)
    }
    B.box(x - side * 0.11, 1.245, 2.079, 0.092, 0.507, 0.272, iron, 14)
    B.box(x - side * 0.169, 1.281, 2.079, 0.023, 0.104, 0.115, chalk, 91)
    frame(B, x - side * 0.151, 3.018, 0, 2.193, 0.472, -side * angle, 164, brass)
    B.box(x - side * 0.67, 0.019, 0, 1.209, 0.021, 3.348, col, 55)
  }
}
function settee(k, x, z, face) {
  const { B, d, furniture } = k
  const yaw = face > 0 ? 0 : Math.PI
  const id = 2 + (d.key & 1)
  furniture(id, x, 0.019, z, 2.731, 1.061, 0.938, yaw, d.kind === 1 ? 0xfbcfa1 : 0xcce0d5)
  B.block(x, 0.561, z, 2.738, 1.077, 0.971)
}
function lowBench(k, x, z, w) {
  const { B } = k
  for (let s of signs) {
    B.box(x + s * w * 0.353, 0.201, z, 0.117, 0.41, 0.514, iron, 14)
    B.box(x + s * w * 0.353, 0.413, z, 0.244, 0.104, 0.566, iron, 14)
  }
  for (let j = -2; j <= 2; j++) B.box(x, 0.484, z + j * 0.132, w, 0.086, 0.113, maple, 51)
  B.block(x, 0.27, z, w, 0.531, 0.684)
}

export function hanging(d) {
  const result = []
  for (let q of signs)
    for (let s of signs) {
      const x = q * d.width * 0.551,
        z = s * d.depth * 0.481
      for (let f of [-1, 1]) {
        const index = (result.length + d.key) % 5
        result.push({ x, z: z + f * 0.163, face: f, index })
      }
    }
  return result
}
function photoHall(k) {
  const { B, d, solid, place } = k
  for (let q of signs)
    for (let s of signs) {
      const x = q * d.width * 0.551,
        z = s * d.depth * 0.481
      const w = Math.min(6.64, d.width * 0.563)
      solid(x, 1.708, z, w, 3.387, 0.193, 0xe6e1d3, 58)
      B.box(x, 0.161, z, w + 0.063, 0.318, 0.309, 0x343e42, 14)
      B.box(x, 3.416, z, w + 0.034, 0.091, 0.267, brass, 14)
      for (let j of signs) {
        B.box(x + j * w * 0.438, d.clear - 0.37, z, 0.043, 0.711, 0.053, iron, 14)
        B.box(x + j * 1.197, 3.423, z, 0.071, 0.054, 1.329, iron, 14)
        for (let n of signs) {
          B.tube(x + j * 1.197, 3.296, z + n * 0.564, 0.142, 0.158, iron, 14, 9, 0.111)
          B.tube(x + j * 1.197, 3.276, z + n * 0.564, 0.116, 0.022, chalk, 91, 9)
        }
      }
      if (q * s === 1) lowBench(k, x, s * (d.depth * 0.76), Math.min(3.68, 0.341 * d.width))
      else place('vase', x + 0.207, 0.019, s * (d.depth * 0.766), 0.63, 2.831)
    }
  for (let { x, z, face, index } of hanging(d)) {
    frame(B, x, 1.796, z, 3.024, 2.303, face > 0 ? 0 : Math.PI, 42 + index, iron, 0.104)
    B.box(x + face * 1.956, 1.362, z, 0.284, 0.211, 0.019, 0xebe7d6)
    for (let i = 0; i < 4; i++)
      B.box(
        x + face * 1.956,
        1.417 - i * 0.035,
        z + 0.016 * face,
        0.221 - (i === 3 ? 0.082 : 0),
        0.011,
        0.012,
        0x4b504f,
      )
  }
  const u = -d.side * (d.width - 1.41)
  frame(B, u, 2.11, 0, 4.314, 1.069, d.side * angle, d.tenant, brass)
  B.box(u - 0.326 * d.side, 1.969, 0, 0.574, 3.816, 5.479, 0x213542, 58)
  B.block(u - 0.326 * d.side, 1.997, 0, 0.592, 3.926, 5.491)
  lowBench(k, u + 1.583 * d.side, 0, 1.834)
}

function bookWall(k, x, z, front, count) {
  const { B, r, furniture } = k
  const heights = [0.052, 0.19, 0.325, 0.465, 0.619, 0.806]
  for (let index = 0; index < count; index++) {
    const u = x + (index + 0.5 - count * 0.5) * 1.471
    const h = 2.39
    furniture(20, u, 0.013, z, 1.465, h, 0.574, front > 0 ? 0 : Math.PI, 0xf2c99b)
    // Books sit on the measured upper faces of the six shelves.
    for (let j = 0; j < 6; j++) {
      const y = 0.013 + h * heights[j]
      if ((index + j) % 3 === 0) {
        furniture(6, u - 0.407, y, z + 0.102 * front, 0.411, 0.274, 0.254, front > 0 ? 0 : Math.PI)
        furniture(
          6,
          u + 0.171,
          y,
          z + 0.084 * front,
          0.621,
          0.255 + 0.044 * r(),
          0.293,
          front > 0 ? 0 : Math.PI,
          r() > 0.5 ? 0xf4d0a2 : 0xbec3b6,
        )
        continue
      }
      let edge = u - 0.644
      const runs = 6 + Math.floor(r() * 4)
      for (let a = 0; a < runs; a++) {
        let width = 1.257 / runs
        const v = z + 0.094 * front,
          top = 0.181 + 0.081 * r(),
          c = ink[Math.floor(r() * ink.length)]
        B.box(edge + width * 0.5, y + top * 0.5, v, width * 0.957, top, 0.308, c, 54)
        if (r() > 0.351)
          B.box(edge + width * 0.5, y + top * 0.763, v + 0.155 * front, width * 0.789, 0.031, 0.016, chalk)
        edge += width
      }
    }
  }
  B.block(x, 1.211, z, count * 1.471, 2.426, 0.593)
}
function books(k) {
  const { B, d, furniture, plant, place } = k
  for (let s of signs) {
    const x = d.side * d.width * 0.54,
      z = d.depth * 0.547 * s
    const count = Math.min(4, Math.floor((d.width * 0.595) / 1.471))
    for (let t of signs) bookWall(k, x, z + 0.294 * t, t, count)
    frame(B, x, 2.735, z + 0.171 * s, 2.296, 0.587, s > 0 ? 0 : Math.PI, 167, oak)
    B.box(x, 2.407, z, 2.674, 0.088, 1.24, oak, 52)
    B.box(x, 2.748, z, 2.51, 0.676, 0.254, iron, 14)
    for (let t of signs) place('succulent', x + t * (count * 0.731 - 0.212), 2.46, z, 0.7 * s, 1.641)
    const desk = -x
    settee(k, desk, z - 0.997 * s, s)
    furniture(9, desk, 0.016, z + 0.403 * s, 0.941, 0.47, 1.832, angle)
    B.block(desk, 0.238, z + 0.403 * s, 1.832, 0.496, 0.962)
    for (let i = 0; i < 4; i++) {
      const u = desk + 0.543,
        v = z + 0.388 * s
      B.box(u, 0.513 + i * 0.051, v, 0.25, 0.048, 0.355, ink[i], 54)
      B.box(u + 0.006, 0.513 + i * 0.051, v, 0.243, 0.033, 0.351, chalk)
    }
    place('enamel', desk + 0.074, 0.492, z + 0.312 * s, 0.528, 0.86)
    plant(desk - 0.631, 0.491, z + 0.381 * s, 0.577, 1.4)
    for (let q of signs) {
      const v = z + 1.693 * s
      furniture(11, desk + 0.664 * q, 0.011, v, 0.834, 0.971, 0.954, (s > 0 ? Math.PI : 0) + s * q * 0.287)
      B.block(desk + 0.664 * q, 0.507, v, 0.886, 1.03, 1.051)
    }
    B.box(desk, 0.012, z + 1.24 * s, 4.157, 0.016, 4.153, 0xa45236, 57)
    B.box(desk, 0.024, z + 1.24 * s, 3.784, 0.009, 3.821, 0xbba575, 55)
    B.box(desk, 0.032, z + 1.24 * s, 3.656, 0.009, 3.711, 0x5e6866, 56)
  }
  const side = -d.side
  const x = side * (d.width - 1.659)
  frame(B, x, 2.423, 0, 4.594, 1.153, -side * angle, 161, brass)
  B.box(x + 0.34 * side, 2.012, 0, 0.62, 3.992, 4.98, oak, 52)
  B.block(x + 0.34 * side, 2.01, 0, 0.66, 4.034, 5.112)
  const u = x - side * 1.492
  B.box(u, 0.506, 0, 0.852, 1.017, 3.871, 0x754934, 53)
  B.box(u, 1.037, 0, 0.971, 0.117, 4.042, ash, 61)
  B.block(u, 0.544, 0, 0.958, 1.127, 4.036)
  place('clock', u, 1.098, 1.405, -angle * side, 1.252)
  furniture(6, u, 1.096, -1.103, 0.458, 0.354, 0.291, -angle * side)
  place('succulent', u, 1.096, -1.661, 1.11, 1.132)
}
// Each seedling has two ranks of bent leaves with a raised central vein.
// Vary the silhouette and hue across the width of the bed.
function seedling(B, x, y, z, r, w) {
  const hues = [0x67984e, 0x335028, 0x719933, 0x3c8254, 0x83a55e, 0x51792f, 0x6c8656, 0x345934]
  const c = hues[Math.floor(hues.length * r())],
    spin = r() * 6.23
  for (let i = 0; i < 11; i++) {
    const a = spin + i * 2.399,
      co = Math.cos(a),
      si = Math.sin(a)
    const span = w * (0.511 + r() * 0.39) * (1 - 0.053 * i)
    const height = w * (0.316 + 0.0416 * i + r() * 0.141)
    const width = span * (0.193 + r() * 0.13)
    const edge = (along, side, h) => [
      x + span * co * along - width * si * side,
      y + h * height,
      z + span * si * along + width * co * side,
    ]
    const root = edge(0, 0, 0),
      mid = edge(0.486, 0, 0.89),
      tip = edge(1, 0, 0.686 + 0.329 * r())
    const right = edge(0.49, 1, 0.738),
      left = edge(0.49, -1, 0.734)
    B.quad(root, right, tip, mid, c, 0, 0.39, 0.09, 0.817 + 0.527 * r())
    B.quad(root, mid, tip, left, c, 0, 0.39, 0.09, 0.846 + 0.536 * r())
  }
}
function garden(k) {
  const { d, B, plant, place, solid, r } = k
  for (let s of signs)
    for (let t of signs) {
      const x = s * d.width * 0.567,
        z = t * d.depth * 0.549
      const w = d.width * 0.497,
        l = d.depth * 0.469
      solid(x, 0.236, z, w, 0.491, l, ash, 61)
      B.box(x, 0.497, z, w - 0.19, 0.048, l - 0.189, 0x593d27, 63)
      for (let q of signs) {
        B.box(x + q * (w * 0.5 - 0.04), 0.487, z, 0.224, 0.153, l + 0.173, chalk, 61)
        B.box(x, 0.487, z + q * (l * 0.5 - 0.04), w + 0.144, 0.153, 0.218, chalk, 61)
        B.box(x + q * w * 0.337, 1.958, z, 0.071, 3.91, 0.078, brass, 14)
        B.box(x + q * w * 0.337, 3.421, z, 0.067, 0.074, l * 0.731, brass, 14)
      }
      B.box(x, 3.428, z, w * 0.733, 0.076, 0.072, brass, 14)
      for (let i = 0; i < 42; i++) {
        const th = (i * Math.PI * 2) / 42 + 0.126
        const q = 0.286 + 0.139 * r()
        const u = x + w * Math.cos(th) * q,
          v = z + l * Math.sin(th) * q
        const size = 0.399 + 0.381 * r()
        seedling(B, u, 0.517, v, r, size)
        if (i % 3 === 0)
          place(t > 0 ? 'gazania' : 'periwinkle', u, 0.547 + size * 0.299, v, th, 2.146 + 0.34 * r())
      }
      for (let i = 0; i < 7; i++) {
        const th = (i * Math.PI * 2) / 7 + 0.332
        const u = x + w * Math.cos(th) * 0.297,
          v = z + l * Math.sin(th) * 0.297
        place('shrub', u, 0.473, v, th, 7.33 + 5.163 * r())
        const n = s * t > 0 ? 'heliophila' : 'gazania'
        for (let j of [-1, 1])
          place(
            n,
            u + 0.35 * Math.cos(th) + j * 0.198 * Math.sin(th),
            0.521,
            v + 0.38 * Math.sin(th) - j * 0.176 * Math.cos(th),
            r() * 6,
            1.26 + r() * 0.365,
          )
      }
      plant(x, 0.526, z, 2.629, r() * 4.66)
      plant(x + 0.91, 0.521, z + 0.581, 1.963, r())
      plant(x - 1.116, 0.518, z - 0.314, 1.436, r() * 2.432)
      let side = 1 - t * 0.1
      for (let u of signs) {
        B.tube(x + u * w * 0.33, 2.691, z, 0.218, 0.238, clay, 60, 12, 0.274)
        B.tube(x + u * w * 0.33, 2.928, z, 0.235, 0.026, 0x482f20)
        place('succulent', x + u * w * 0.33, 2.946, z, side, 1.992)
        for (let j of signs)
          B.beam([x + u * w * 0.33 + j * 0.225, 2.89, z], [x + u * w * 0.33, 3.421, z], 0.019, iron, 14)
      }
    }
  for (let q of signs) {
    const x = -d.side * (d.width - 2.451),
      z = q * 1.347
    place('bench', x, 0.014, z, d.side * angle, 1.347)
    B.block(x, 0.617, z, 0.699, 1.211, 1.578)
  }
  const u = -d.side * (d.width - 1.356)
  frame(B, u, 2.401, 0, 3.879, 0.946, d.side * angle, 162, brass)
  B.box(u - d.side * 0.281, 2.022, 0, 0.479, 3.889, 5.027, 0x26514a, 14)
  B.block(u - d.side * 0.281, 1.992, 0, 0.49, 3.96, 5.084)
}
function orchard(k) {
  const { d, B, solid, place, plant, r } = k
  for (let s of signs)
    for (let t of signs) {
      const x = s * d.width * 0.552,
        z = t * d.depth * 0.553
      const w = 4.153
      solid(x, 0.459, z, w, 0.913, 1.659, oak, 51)
      B.box(x, 0.947, z, w + 0.057, 0.132, 1.752, maple, 50)
      for (let q of signs) {
        B.box(x + q * 1.944, 1.996, z, 0.108, 3.84, 0.119, oak, 53)
        B.box(x + q * 1.944, 2.931, z, 0.116, 0.153, 2.869, brass, 14)
        B.box(x, 0.419, z + 0.847 * q, w - 0.166, 0.561, 0.021, 0x774325, 53)
        for (let j = -6; j <= 6; j++)
          B.box(x + 0.302 * j, 0.452, z + 0.869 * q, 0.034, 0.721, 0.058, maple, 50)
      }
      for (let j = -7; j <= 7; j++) {
        const u = x + 0.287 * j,
          c = j % 2 === 0 ? 0x853722 : 0xeae2cc
        for (let q of signs) {
          B.quad(
            [u - 0.146, 3.51, z],
            [u + 0.146, 3.51, z],
            [u + 0.146, 2.985, z + q * 1.411],
            [u - 0.146, 2.985, z + q * 1.411],
            c,
            55,
            0.29,
            1.671,
          )
          B.box(u, 2.869, z + q * 1.401, 0.291, 0.251, 0.041, c, 55)
        }
      }
      for (let j = 0; j < 4; j++) {
        const u = x - 0.438 * 3 + 0.876 * j
        for (let q of signs) {
          place('crate', u, 1.014, z + 0.42 * q, 0, 1.029)
          if (q * s > 0) {
            for (let f = -2; f <= 2; f++)
              for (let g of signs)
                place('apple', u + f * 0.139, 1.339, z + 0.42 * q + 0.081 * g, r() * 6, 1.28 + r() * 0.18)
          } else {
            for (let f = -1; f <= 1; f++)
              place('bananas', u + f * 0.206, 1.339, z + 0.42 * q, r() - 0.43, 1.321)
          }
          B.box(u, 1.231, z + 0.638 * q, 0.231, 0.136, 0.023, 0xeee2bd)
          B.box(u, 1.251, z + 0.653 * q, 0.166, 0.016, 0.013, iron)
        }
      }
      for (let q of signs) {
        const u = x + q * 1.669,
          v = z - t * 1.489
        place('barrel', u, 0.007, v, 0.321 * q, 1.129)
        plant(u, 1.031, v, 0.871, q * 0.476)
        B.block(u, 0.551, v, 0.843, 1.111, 0.867)
      }
      const label = s * t > 0 ? 166 : 163
      for (let q of signs) frame(B, x, 2.479, z + 0.117 * q, 2.67, 0.607, q > 0 ? 0 : Math.PI, label, oak)
      B.box(x, 2.487, z, 2.737, 0.676, 0.174, oak, 52)
      B.box(x, 2.923, z, 0.104, 0.827, 0.084, iron, 14)
    }
  const u = -d.side * (d.width - 1.479)
  frame(B, u, 2.08, 0, 4.325, 1.098, d.side * angle, 163, brass)
  B.box(u - d.side * 0.279, 2, 0, 0.479, 3.887, 4.859, oak, 50)
  B.block(u - d.side * 0.279, 2, 0, 0.519, 3.948, 4.941)
  lowBench(k, u + d.side * 1.456, 0, 1.842)
}
export function foyer(d) {
  const k = fitout(d, d.floor)
  lobby(k)
  ;[photoHall, books, garden, orchard][d.kind](k)
  return k.build()
}

export function terrace(d) {
  const k = fitout(d, d.roof)
  const { B, place, plant, r } = k
  const { rx, rz } = d,
    style = enamel[d.kind]
  B.box(0, -0.024, 0, rx * 1.979, 0.062, rz * 1.968, 0x8e775d, 51)
  for (let s of signs) {
    B.box(0, 0.019, s * 1.596, rx * 1.942, 0.018, 0.076, brass, 14)
    B.box(0, 0.841, s * rz, rx * 2, 0.031, 0.056, brass, 14)
    if (d.link) B.box(-d.side * rx, 0.841, s * (rz + 2.059) * 0.5, 0.056, 0.036, rz - 2.059, brass, 14)
    else if (s === 1) B.box(-d.side * rx, 0.841, 0, 0.056, 0.036, rz * 2, brass, 14)
    let steps = Math.ceil(rx * 1.25)
    for (let j = 1; j < steps; j++) {
      B.box(-rx + (2 * rx * j) / steps, 0.859, s * rz, 0.049, 0.641, 0.053, iron, 14)
    }
    steps = Math.ceil(rz * 0.56)
    for (let j = 1; j < steps; j++) {
      const z = (s * rz * j) / steps
      for (let q of signs)
        if ((!d.link && q !== d.side) || Math.abs(z) > 2.1) {
          B.box(q * rx, 0.858, z, 0.046, 0.642, 0.058, iron, 14)
        }
    }
    const length = rx * 0.974,
      z = s * rz * 0.581
    for (let t of signs) {
      const x = rx * 0.497 * t
      B.box(x, 1.63, z, 0.142, 3.244, 0.178, iron, 14)
      B.box(x, 0.446, z, 0.193, 0.882, 0.222, brass, 14)
      B.box(x, 3.144, z, 0.202, 0.187, 3.814, iron, 14)
      B.box(x, 2.664, z, 0.213, 0.244, 0.223, 0xf8d49c, 68)
      const u = t * rx * 0.775,
        v = rz * 0.779 * s
      B.box(u, 0.379, v, rx * 0.227, 0.717, rz * 0.232, 0xbcb1a2, 61)
      B.box(u, 0.718, v, rx * 0.203, 0.043, rz * 0.208, 0x51372a, 63)
      plant(u, 0.74, v, 1.771 + r() * 0.672, s * t)
      for (let j = 0; j < 12; j++) {
        const a = (j * Math.PI) / 6
        seedling(
          B,
          u + Math.cos(a) * rx * 0.076,
          0.739,
          v + Math.sin(a) * rz * 0.076,
          r,
          0.497 + r() * 0.388,
        )
      }
      for (let j = 0; j < 7; j++) {
        const a = (j * Math.PI * 2) / 7
        const l = u + Math.cos(a) * rx * 0.074,
          m = v + Math.sin(a) * rz * 0.079
        place('shrub', l, 0.689, m, a, 3.554 + r() * 1.951)
      }
    }
    const count = Math.ceil(length / 0.297)
    for (let j = 0; j <= count; j++) {
      const x = (j / count - 0.5) * length
      B.box(x, 3.344, z, 0.167, 0.214, 3.748, maple, 51)
    }
    for (let a of signs) {
      B.box(0, 3.104, z + a * 1.491, length + 0.324, 0.19, 0.176, style, 14)
      B.box(0, 2.988, z + a * 1.478, length - 0.631, 0.039, 0.063, chalk, 68)
    }
    if (d.kind % 2 === 0) {
      lowBench(k, 0, z, length * 0.795)
      for (let t of signs) plant(length * 0.425 * t, 0.021, z, 1.48, r() * 5)
    } else {
      const count = Math.max(2, Math.round(length / 2.352))
      for (let i = 0; i < count; i++)
        place('bench', ((i + 0.5 - count * 0.5) * length) / count, 0.019, z, s > 0 ? Math.PI : 0, 1.437)
    }
  }
  return k.build()
}
