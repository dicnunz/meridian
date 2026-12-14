// The Daily Arc. Each window serves a different side of the
// station. News on the east, the line guide on the north side
// and a self-service parcel drawer on the west.
import { counters, seedling, hallPt } from './address.js'
import { C, M, PI, tau, circle, flash, jewel, plate, disc, stud, arc, spline, globeLamp } from '../iron.js'
import { framePrint } from '../wayfinding.js'
import { patch, pipe, turned, pivot, bevel } from '../../craft.js'
import { bill, price, grip, panel, warmLight, papers, chime, hinge, moulding } from './fixture.js'
import { print } from '../press.js'

const green = 0x18614e,
  pine = 0x164035,
  rim = 0x286554,
  trim = 0x144e46,
  tarnish = 0xae7f54,
  wood = 0x7c4c2b
function cupola(B, T) {
  // Copper hip cap with folded seams along the eight corners.
  let loop = (y, x, z, c) => {
    return [
      [x - c, y, z],
      [x, y, z - c],
      [x, y, -z + c],
      [x - c, y, -z],
      [-x + c, y, -z],
      [-x, y, -z + c],
      [-x, y, z - c],
      [-x + c, y, z],
    ]
  }
  let prev = loop(2.756, 2.29, 1.53, 0.432)
  function hip(c, m, ...p) {
    const next = loop(...p)
    for (let i = 0; i < 8; i++) {
      const k = (i + 1) % 8,
        d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
      B.quad(prev[i], prev[k], next[k], next[i], c, m, d(prev[i], prev[k]), d(prev[i], next[i]))
    }
    prev = next
  }
  for (let i = 0; i < 8; i++)
    B.quad(prev[(i + 1) % 8], prev[i], [0, 2.756, 0], [0, 2.756, 0], wood, M.wood, 2, 1)
  hip(trim, M.iron, 2.88, 2.444, 1.699, 0.479)
  hip(C.brass, M.brass, 2.948, 2.471, 1.727, 0.501)
  hip(green, M.iron, 3.012, 2.357, 1.614, 0.447)
  hip(C.brass, M.brass, 3.047, 2.37, 1.623, 0.448)
  hip(pine, M.copper, 3.123, 2.469, 1.728, 0.5)
  hip(C.brass, M.brass, 3.159, 2.463, 1.727, 0.498)
  const end = prev
  hip(0x1f5045, M.iron, 3.526, 1.949, 1.182, 0.349)
  const bend = prev
  hip(0x2c6957, M.copper, 3.822, 0.921, 0.389, 0.202)
  const crown = prev
  hip(C.brass, M.brass, 3.86, 0.932, 0.395, 0.213)
  hip(pine, M.copper, 3.948, 0.847, 0.33, 0.198)
  hip(C.rail, M.iron, 3.968, 0, 0, 0)
  for (let i = 0; i < 8; i++) {
    const j = (i + 1) % 8
    let along = (q, a) => [0, 1, 2].map((k) => q[i][k] * (1 - a) + q[j][k] * a)
    let n = i % 4 === 3 ? 11 : i % 4 === 1 ? 7 : 2
    for (let k = 0; k < n; k++) {
      let start = along(end, k / n),
        stop = along(crown, k / n)
      let mid = along(bend, k / n)
      mid[1] += 0.017
      start[1] += 0.018
      stop[1] += 0.017
      let col = k ? 0x457c64 : 0xa58659
      T.beam(start, mid, 0.024, col, M.brass)
      T.beam(mid, stop, 0.024, col, M.brass)
    }
  }
  for (let x of [-0.701, 0.701]) {
    B.tube(x, 3.921, 0, 0.093, 0.117, C.rail, M.iron, 8)
    jewel(B, x, 4.108, 0, 0.095, 0.107, C.brass, M.brass, 10, 6)
  }
  for (let k of [-1, 1])
    pivot(B, 0, 0, 0, k > 0 ? 0 : PI, () => {
      framePrint(B, 0, 2.827, 1.769, 2.916, 0.695, 'news', true, C.enamel, 0.044, 0.087)
      for (let s of [-1, 1]) {
        B.beam([s * 1.36, 3.159, 1.697], [s * 1.36, 2.673, 1.737], 0.049, C.iron, M.iron)
        warmLight(B, s * 1.139, 2.65, 1.497, 0.163, C.rail)
        globeLamp(B, s * 1.723, 2.566, 1.432, 0.11)
        B.tube(s * 1.723, 2.698, 1.432, 0.024, 0.171, C.copper, M.brass, 6)
      }
    })
}
// A tier of shallow drawers for held parcels, with a self-inking
// label dispenser on the top. The desk number matches the paper.
function pigeonholes(B, T, D) {
  for (let Q of [B, T, D])
    pivot(Q, 0.489, 0, -1.117, PI, () => {
      if (Q === B) {
        B.box(0, 1.234, 0, 2.976, 2.466, 0.156, C.teak, M.wood)
        B.block(0, 1.234, 0.081, 3.007, 2.466, 0.341)
        B.box(0, 2.107, 0.098, 2.944, 0.569, 0.178, trim, M.iron)
        framePrint(B, 0, 2.09, 0.194, 0.911, 0.442, 'runner', true, trim, 0.031, 0.068)
        for (let x of [-1.269, 1.269]) print(B, x, 2.104, 0.193, 0.385, 0.385, 'stamp')
        B.box(0, 0.34, 0.098, 2.943, 0.682, 0.202, trim, M.iron)
        B.box(0, 0.847, 0.267, 2.99, 0.089, 0.527, C.teak, M.wood)
        B.block(0, 0.741, 0.318, 2.931, 0.261, 0.397)
        for (let i of [-1, 0, 1]) panel(B, i * 0.931, 0.376, 0.202, 0.898, 0.531, pine, green)
        for (let x of [-1.463, 1.463]) B.box(x, 1.304, 0.186, 0.076, 1.069, 0.219, C.brown, M.wood)
        for (let j = 0; j < 4; j++) B.box(0, 0.89 + j * 0.301, 0.172, 2.927, 0.046, 0.221, C.oak, M.wood)
      }
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 7; i++) {
          const x = (i - 3) * 0.402,
            y = 1.031 + 0.301 * j
          if (Q === B) B.box(x, y, 0.211, 0.391, 0.24, 0.134, (i + j) % 2 ? 0x98592c : 0x86402e, M.wood)
          if (Q === T) {
            T.box(x, y + 0.029, 0.292, 0.157, 0.092, 0.026, C.copper, M.brass)
            T.box(x, y + 0.029, 0.307, 0.129, 0.066, 0.006, C.cream, M.paper)
            grip(T, x, y - 0.065, 0.283, 0.092, tarnish)
          }
          if (Q === D) {
            for (let k of [-1, 1]) stud(D, x + k * 0.071, y + 0.028, 0.308, 0.006)
            for (let k of [-1, 1])
              D.box(x, y + 0.029 + 0.013 * k, 0.312, 0.092 - 0.023 * k, 0.004, 0.003, C.brown, M.flat)
          }
        }
      if (Q === T) {
        for (let i = 0; i < 3; i++)
          pivot(T, -0.884, 0.894 + i * 0.033, 0.423, i * 0.056, () =>
            papers(T, 0, 0, 0, 'daily', 0.281, 0.231, 0.032),
          )
        T.box(0.891, 0.971, 0.383, 0.411, 0.161, 0.273, 0xcb905f, M.paper)
        T.box(0.891, 1.057, 0.383, 0.05, 0.014, 0.276, C.light, M.lace)
        T.box(0.891, 0.978, 0.526, 0.05, 0.167, 0.017, C.light, M.lace)
        bill(T, 0.981, 1.06, 0.381, 0.109, 0.117, 'stamp', PI * 0.5)
      }
    })
}

// Glass side cases carrying the actual covers, recessed behind
// vertical brass stops and one hinged glazed leaf.
function rack(B, T, D, G, x, z, w, rows, side, r) {
  const dx = w / 5
  for (let Q of [B, T, D, G])
    pivot(Q, x, 0, z, side * PI * 0.5, () => {
      if (Q === B) {
        B.box(0, 1.309, 0.008, w, 2.618, 0.124, pine, M.wood)
        B.block(0, 1.309, 0.124, w + 0.021, 2.618, 0.349)
        B.box(0, 0.184, 0.131, w, 0.336, 0.301, trim, M.iron)
        B.box(0, 0.065, 0.117, w + 0.096, 0.126, 0.411, C.night, M.iron)
        B.box(0, 0.339, 0.114, w + 0.067, 0.042, 0.372, C.brass, M.brass)
        B.box(0, 2.417, 0.134, w, 0.228, 0.339, green, M.wood)
        for (let k of [-1, 1]) {
          B.box(k * (w * 0.5 - 0.031), 1.386, 0.155, 0.067, 2.069, 0.279, C.oak, M.wood)
          B.box(k * (w * 0.5 - 0.038), 1.357, 0.307, 0.044, 2.026, 0.043, C.brass, M.brass)
        }
        for (let j = 0; j < rows; j++) B.box(0, 0.403 + j * 0.377, 0.172, w, 0.047, 0.276, C.teak, M.wood)
        B.box(0, 2.294, 0.292, w - 0.17, 0.048, 0.063, C.lamp, M.lamp)
      } else if (Q === G) plate(G, 0, 1.361, 0.334, w - 0.09, 2.011, C.sky, M.frosted)
      else if (Q === T) {
        for (let j = 0; j < rows; j++) {
          let h = 0.437 + j * 0.377
          for (let i = 0; i < 5; i++) {
            let u = (i - 2) * (dx - 0.027),
              w0 = dx - 0.04,
              h0 = w0 * 1.419
            let key =
              i === 0 && j === 2 ? 'daily' : i === 4 && j === 0 ? 'visit' : 'book' + ((i + j * 2) % 8)
            let a = 0.121 + r() * 0.12
            T.box(u, h + h0 * 0.474, 0.143, w0 - 0.009, h0 * 0.952, 0.103, 0xb9a889, M.paper)
            bill(T, u, h + h0 * 0.487, 0.24, w0, h0, key, a)
          }
          T.box(0, h + 0.057, 0.291, w - 0.1, 0.012, 0.018, C.brass, M.brass)
        }
        for (let i of [0, 1, 2]) hinge(T, -0.5 * w + 0.021, 0.661 + i * 0.696, 0.341, 0.169, 0.011)
      }
      if (Q === D) {
        for (let k of [-1, 1])
          for (let j = 0; j < 10; j++) stud(D, k * (w * 0.5 - 0.039), 0.407 + 0.208 * j, 0.333, 0.007)
        grip(D, 0.5 * w - 0.117, 1.217, 0.342, 0.066)
      }
    })
}
function travelGuide(B, T, G) {
  pivot(B, 2.011, 0, 0, PI * 0.5, () => {
    B.box(0, 1.25, 0, 1.812, 2.498, 0.163, trim, M.iron)
    B.block(0, 1.25, 0.062, 1.837, 2.498, 0.309)
    panel(B, 0, 0.34, 0.11, 1.701, 0.594, pine, green)
    B.box(0, 0.721, 0.141, 1.932, 0.11, 0.401, C.teak, M.wood)
    B.block(0, 0.721, 0.141, 1.932, 0.11, 0.401)
    for (let k of [-1, 1]) B.box(k * 0.849, 1.526, 0.152, 0.031, 1.514, 0.087, C.brass, M.brass)
    framePrint(B, -0.301, 1.56, 0.197, 0.917, 1.36, 'route', true, C.iron, 0.035, 0.09)
    framePrint(B, 0.508, 1.929, 0.19, 0.463, 0.69, 'rail', false, C.iron, 0.028, 0.08)
    framePrint(B, 0.508, 1.189, 0.19, 0.463, 0.69, 'portrait', false, C.iron, 0.028, 0.08)
    B.box(0, 2.357, 0.23, 1.781, 0.063, 0.279, C.rail, M.iron)
    B.box(0, 2.321, 0.317, 1.422, 0.037, 0.044, C.lamp, M.lamp)
  })
  pivot(T, 2.011, 0, 0, PI * 0.5, () => {
    for (let i = 0; i < 3; i++)
      papers(T, 0.391 * i - 0.389, 0.778, 0.231, 'route', 0.147, 0.22, 0.039 * (i + 1))
    for (let k of [-1, 1]) for (let j = 0; j < 4; j++) stud(T, k * 0.849, 0.839 + j * 0.445, 0.198, 0.012)
  })
  pivot(G, 2.011, 0, 0, PI * 0.5, () => plate(G, 0, 1.531, 0.258, 1.685, 1.483, C.sky, M.pane))
}

function reading(B, T, F, r) {
  // Counter sloped towards the customer.
  B.box(0, 0.47, 0.963, 3.735, 0.941, 0.551, pine, M.iron)
  B.box(0, 0.061, 0.963, 3.764, 0.122, 0.714, C.night, M.iron)
  B.block(0, 0.49, 1.012, 3.786, 0.976, 0.753)
  for (let i = -2; i <= 2; i++) panel(B, 0.733 * i, 0.518, 1.247, 0.727, 0.752, pine, green, M.iron)
  B.box(0, 0.953, 1.043, 3.895, 0.091, 0.708, wood, M.wood)
  B.box(0, 0.977, 1.413, 3.866, 0.031, 0.038, C.brass, M.brass)
  for (let end of [-1, 1]) {
    let x = end * 1.329
    B.box(x, 1.237, 0.899, 0.995, 0.504, 0.141, C.oak, M.wood)
    B.box(x, 1.114, 1.097, 0.992, 0.218, 0.16, C.teak, M.wood)
    for (let j = 0; j < 2; j++) {
      let z = 1.329 - j * 0.248,
        y = 1.047 + j * 0.259
      B.box(x, y - 0.027, z - 0.094, 1.031, 0.046, 0.241, C.oak, M.wood)
      B.box(x, y + 0.043, z + 0.016, 1.016, 0.031, 0.036, tarnish, M.brass)
      for (let i = -1; i <= 1; i++) {
        let u = x + 0.313 * i
        let key = i === 0 && end < 0 ? 'daily' : 'book' + ((i + j * 3 + (end > 0 ? 3 : 0) + 1) % 8)
        T.box(u, y + 0.126, z - 0.156, 0.294, 0.278, 0.108, 0xc0ad94, M.paper)
        bill(T, u, y + 0.193, z - 0.079, 0.289, 0.414, key, 0.318)
        F.box(u, y + 0.053, z + 0.021, 0.051, 0.061, 0.009, C.cream, M.paper)
      }
      for (let k of [-0.5, 0.5]) T.box(x + k, y + 0.079, z - 0.103, 0.021, 0.163, 0.233, wood, M.wood)
    }
  }
  for (let i = 0; i < 3; i++) {
    let u = i === 0 ? -0.543 : i === 1 ? -0.193 : 0.479
    let v = 1.071 + 0.064 * i
    pivot(T, u, 1.001, v, r.alt() * 0.081, () => {
      let h = 0.018
      for (let k = 0; k < i + 2; k++)
        pivot(T, r.alt() * 0.016, k * h, r.alt() * 0.011, r.alt() * 0.086, () =>
          papers(T, 0, 0, 0, i === 1 ? 'rail' : 'daily', 0.299, 0.376, h),
        )
    })
  }
  chime(T, 0.139, 1.002, 1.227)
  pivot(T, 0.389, 1.004, 0.794, 0.184, () => {
    T.tube(0, 0, 0, 0.046, 0.099, C.cream, M.ceramic, 11, 0.054)
    T.tube(0, 0.101, 0, 0.047, 0.003, C.brown, M.flat, 11)
    for (let i = 0; i < 8; i++)
      T.beam(
        [0, 0.046, 0],
        [r.alt() * 0.066, 0.116 + r() * 0.139, r.alt() * 0.053],
        0.011,
        r.pick([C.brass, C.sage, C.red, C.maple, C.black]),
        M.wood,
      )
  })
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.309,
      y = 2.303 + r.alt() * 0.047,
      z = 1.162
    let key = i === -2 ? 'daily' : 'book' + ((i + 5) % 8)
    bill(T, x, y, z, 0.245, 0.357, key, -0.093)
    T.box(x, y + 0.181, z, 0.071, 0.043, 0.037, C.brass, M.brass)
    F.beam([x, y + 0.173, z], [x, 2.642, 1.201], 0.009, C.brown, M.wood)
  }
  // A string of visible bulbs on a folded channel.
  B.box(0, 2.515, 1.208, 3.831, 0.147, 0.177, C.teak, M.wood)
  B.box(0, 2.469, 1.221, 3.816, 0.022, 0.186, C.brass, M.brass)
  for (let i = -6; i <= 6; i++) jewel(T, i * 0.269, 2.539, 1.297, 0.034, 0.037, C.lamp, M.lamp, 6, 4)
  pivot(B, 0, 0, 0, PI, () => {
    for (let i of [-1, 0, 1]) {
      B.box(i * 1.146, 0.498, -0.63, 1.114, 0.837, 0.104, C.maple, M.wood)
      for (let j = 0; j < 3; j++)
        panel(B, i * 1.146, 0.234 + 0.273 * j, -0.554, 1.086, 0.251, C.oak, C.teak)
    }
  })
  pivot(T, 0, 0, 0, PI, () => {
    for (let i of [-1, 0, 1])
      for (let j = 0; j < 3; j++) grip(T, i * 1.146, 0.234 + 0.273 * j, -0.507, 0.225)
  })
}
export function daily({ body: B, goods: T, trim: D, fine: F, panes: G }) {
  let r = seedling(3376)
  for (let Q of [B, T, D, F, G]) Q.origin(...counters.daily)
  cupola(B, D)
  for (let s of [-1, 1])
    for (let k of [-1, 1]) {
      let x = 1.93 * s,
        z = 1.106 * k
      B.tube(x, 0.119, z, 0.123, 2.694, green, M.iron, 9, 0.084)
      B.column(x, 1.373, z, 0.118, 2.746)
      B.tube(x, 0, z, 0.152, 0.177, C.night, M.iron, 9)
      for (let h of [0.192, 0.944, 1.127, 2.392, 2.641]) B.tube(x, h, z, 0.122, 0.057, C.brass, M.brass, 9)
      turned(
        D,
        x,
        2.427,
        z,
        [
          [0.096, 0],
          [0.111, 0.074],
          [0.189, 0.164],
          [0.178, 0.216],
          [0.229, 0.315],
        ],
        pine,
        M.iron,
        12,
      )
      D.beam([x, 2.194, z], [x - s * 0.429, 2.747, z], 0.057, tarnish, M.brass)
      D.beam([x, 2.27, z], [x, 2.76, z - k * 0.516], 0.063, tarnish, M.brass)
    }
  B.box(0, 2.616, -1.118, 3.888, 0.239, 0.153, pine, M.iron)
  B.box(0, 2.639, 1.13, 3.888, 0.229, 0.147, pine, M.iron)
  for (let x of [-2.024, 2.024]) B.box(x, 2.62, 0, 0.155, 0.275, 2.191, pine, M.iron)
  reading(B, T, F, r)
  // Side by side notices hang on the reverse of the parcel wall.
  for (let i = -1; i <= 1; i++) {
    let x = 0.481 + i * 0.921
    panel(B, x, 1.298, -0.998, 0.911, 2.282, pine, trim)
    framePrint(
      B,
      x,
      1.571,
      -0.903,
      0.742,
      1.105,
      ['portrait', 'rail', 'visit'][i + 1],
      false,
      C.teak,
      0.022,
      0.035,
    )
    for (let j = 0; j < 3; j++) {
      B.box(x, 0.301 + j * 0.216, -0.864, 0.842, 0.199, 0.173, wood, M.wood)
      grip(T, x, 0.302 + j * 0.216, -0.761, 0.166)
    }
    B.box(x, 0.903, -0.846, 0.908, 0.061, 0.283, C.maple, M.wood)
  }
  B.block(0.481, 0.611, -0.797, 2.703, 1.216, 0.162)
  pigeonholes(B, T, D)
  rack(B, T, D, G, -2.011, 0, 1.828, 5, -1, r)
  travelGuide(B, T, G)
  for (let s of [-1, 1]) {
    pivot(B, 2.32 * s, 2.68, 0, s * PI * 0.5, () => {
      framePrint(B, 0, 0, 0, 1.634, 0.389, s < 0 ? 'news' : 'platform', true, green, 0.028, 0.076)
    })
  }
}
