import { counters, seedling } from './address.js'
import { C, M, PI, tau, circle, flash, jewel, plate, disc, stud, arc, spline, globeLamp } from '../iron.js'
import { framePrint } from '../wayfinding.js'
import { patch, pipe, turned, pivot } from '../../craft.js'
import { bill, price, grip, panel, warmLight, papers, chime, hinge, moulding } from './fixture.js'
import { print } from '../press.js'

const navy = 0x1d3c51,
  denim = 0x24526c,
  lapis = 0x294158,
  ink = 0x132439,
  nut = 0x714123
const cloths = [0x17324b, 0x256b49, 0x963948, 0xe9bc79, 0xe2b632, 0x0a422e, 0x1c2637, 0x6a384e]
const papershell = [0xe1d3b5, 0xf3e4ba, 0xe4dabb, 0xd6c9b4, 0xd1c5a6]
export function stacking(T, x, y, z, r, count = 4, size = 1, seed = 0) {
  let h = y
  for (let i = 0; i < count; i++) {
    let k = (i + seed) % 8,
      depth = (0.22 + r() * 0.072) * size,
      t = r() * 0.031 * size + 0.026 * size,
      w = depth * 0.733
    let col = cloths[k]
    pivot(T, x + r.alt() * 0.021, h, z + r.alt() * 0.017, r.alt() * 0.176, () => {
      if (i === count - 1) {
        T.box(0, t * 0.091, 0, w, 0.006, depth, col, M.lace)
        T.box(0, t * 0.51, 0, w - 0.015, t - 0.011, depth - 0.011, r.pick(papershell), M.paper)
        T.box(0, t - 0.0031, 0, w, 0.006, depth, col, M.lace)
        bill(T, 0, t + 0.0016, 0, w, depth, 'book' + k, PI * 0.5)
        T.box(-0.499 * w, t * 0.5, 0, 0.009, t, depth, col, M.lace)
      } else {
        T.box(0, t * 0.5, 0, w, t, depth, col, M.lace)
        plate(T, 0, t * 0.499, 0.5 * depth + 0.00105, w - 0.018, t * 0.739, r.pick(papershell), M.paper)
      }
    })
    h += t + 0.0006
  }
  return h
}
function row(T, x, y, z, w, r, k, inline) {
  let u = x - w * 0.5,
    i = 0,
    hmax = 0.297
  // Stacks are a single solid at a distance. Narrow, hand laid
  // fore-edges give cast shadows on the book behind.
  while (u < x + w * 0.5 - 0.048) {
    let faceOut = inline && i % 13 === 4
    let h = 0.211 + r() * 0.086,
      d = h * 0.642
    let dx = faceOut ? d : 0.031 + 0.038 * r()
    if (u + dx > x + w * 0.5) break
    let a = u + dx * 0.5,
      id = Math.floor(r() * 16),
      cover = Math.floor(r() * 8)
    let colour = cloths[cover]
    let v = z + 0.059 + d * 0.5 + 0.044 * r()
    if (faceOut) {
      T.box(a, y + 0.5 * h, v - 0.026, dx, h, 0.053, colour, M.lace)
      print(T, a, y + h * 0.5, v + 0.002, dx, h, 'book' + cover)
    } else {
      let m = u + dx,
        base = y + 0.004,
        top = y + h
      const rear = v - d
      // The enclosing shelf hides the back and the lower edge.
      print(T, a, y + 0.5 * h, v, dx, h, 'spine' + id)
      T.quad([u, base, rear], [u, base, v], [u, top, v], [u, top, rear], colour, M.lace, d, h)
      T.quad([m, base, v], [m, base, rear], [m, top, rear], [m, top, v], colour, M.lace, d, h)
      T.quad([u, top, v], [m, top, v], [m, top, rear], [u, top, rear], r.pick(papershell), M.paper, dx, d)
    }
    i++
    u += dx + 0.002
  }
}
export function shelves(B, T, x, y, z, w, n, r, offset = 0, inline = true) {
  let h = n * 0.343 + 0.083
  B.box(x, y + h * 0.5, z, w, h, 0.119, nut, M.wood)
  B.block(x, y + h * 0.5, z + 0.102, w, h, 0.348)
  for (let k of [-1, 1]) {
    B.box(x + k * (w * 0.5 - 0.025), y + h * 0.5, z + 0.104, 0.053, h, 0.327, C.oak, M.wood)
    B.box(x + k * (w * 0.5 - 0.025), y + h * 0.5, z + 0.256, 0.019, h, 0.047, C.brass, M.brass)
  }
  for (let i = 0; i <= n; i++) {
    let v = y + i * 0.343 + 0.032
    B.box(x, v, z + 0.102, w, 0.039, 0.346, C.teak, M.wood)
    B.box(x, v + 0.016, z + 0.278, w, 0.014, 0.022, C.copper, M.brass)
    if (i === n) continue
    let col = cloths[(offset + i) % 8]
    // Solid row set behind the readable individual volumes.
    B.box(x, v + 0.112, z + 0.081, w - 0.117, 0.181, 0.068, col, M.lace)
    row(T, x, v + 0.019, z + 0.012, w - 0.117, r, i * 3 + offset, inline)
  }
}
// Bronze anglepoise lamp with a rolled green shade.
export function libraryLamp(T, x, y, z) {
  turned(
    T,
    x,
    y,
    z,
    [
      [0.139, 0],
      [0.139, 0.016],
      [0.126, 0.027],
      [0.092, 0.036],
      [0.071, 0.064],
      [0.024, 0.072],
      [0.021, 0.123],
      [0.014, 0.128],
      [0.013, 0.542],
    ],
    C.brass,
    M.brass,
    12,
  )
  for (let k of [-1, 1]) {
    spline(
      T,
      [x, y + 0.38, z],
      [x + k * 0.171, y + 0.387, z],
      [x + k * 0.192, y + 0.447, z],
      [x + k * 0.181, y + 0.526, z + 0.042],
      0.012,
      C.copper,
      M.brass,
      8,
      5,
    )
    stud(T, x + k * 0.195, y + 0.522, z + 0.081)
  }
  patch(
    T,
    4,
    12,
    (s, t) => {
      let a = (t - 0.5) * PI * 1.27,
        b = Math.sin(s * PI) * 0.016
      return [
        [
          x + (s - 0.5) * 0.382,
          y + 0.496 + (0.101 + b) * Math.cos(a),
          z + 0.069 + (0.096 + b) * Math.sin(a),
        ],
        [0, Math.cos(a), Math.sin(a)],
        s * 0.39,
        t * 0.294,
      ]
    },
    0x166245,
    M.iron,
  )
  for (let k of [-1, 1]) T.box(x, y + 0.451, z + 0.069 + k * 0.101, 0.391, 0.017, 0.017, C.brass, M.brass)
  T.box(x, y + 0.462, z + 0.069, 0.286, 0.043, 0.133, C.lamp, M.bulb)
  T.beam([x - 0.156, y + 0.509, z + 0.111], [x - 0.156, y + 0.367, z + 0.127], 0.004, C.brass, M.brass)
  stud(T, x - 0.156, y + 0.371, z + 0.127, 0.009)
}

// The bookshop's open-air porch has a barrel-vaulted roof and
// daylight clerestory. Glazing and canvas are independent surfaces.
function port(B, D, G) {
  for (let k of [-1, 1]) {
    const z = 1.353 * k
    for (let s of [-1, 1]) {
      let x = 2.308 * s
      B.tube(x, 0.112, z, 0.094, 2.728, denim, M.iron, 8, 0.079)
      B.tube(x, 0.0, z, 0.139, 0.15, ink, M.iron, 8)
      B.column(x, 1.419, z, 0.118, 2.838)
      for (let h of [0.181, 0.939, 2.411, 2.678]) B.tube(x, h, z, 0.112, 0.061, C.brass, M.brass, 9)
      spline(
        B,
        [x, 2.206, z],
        [x, 2.619, z],
        [x - s * 0.332, 2.827, z],
        [x - s * 0.738, 2.827, z],
        0.056,
        navy,
        M.iron,
        7,
        6,
      )
      circle(D, x - s * 0.221, 2.618, z, 0.137, 0.029, 0.087, C.brass, M.brass, 12)
      stud(D, x - s * 0.221, 2.611, z * 0.995, 0.046)
    }
    B.box(0, 2.82, z, 4.814, 0.207, 0.186, navy, M.iron)
    B.box(0, 2.751, z, 4.831, 0.036, 0.211, C.brass, M.brass)
    pivot(B, 0, 0, z, k === 1 ? 0 : PI, () => {
      framePrint(B, 0, 2.757, 0.135, 2.778, 0.682, 'books', true, ink, 0.048, 0.083)
      for (let i of [-1, 1]) {
        B.beam([i * 1.122, 2.961, 0.041], [i * 1.122, 3.473, 0.041], 0.04, navy, M.iron)
        warmLight(B, i * 1.586, 2.601, 0.062, 0.157, navy)
        B.beam([i * 1.633, 2.952, 0.013], [i * 1.633, 3.369, 0.013], 0.044, C.copper, M.brass)
      }
      arc(B, 0, 2.856, 0, 2.581, 0.773, 0.113, 0.142, -PI * 0.5, PI * 0.5, navy, M.iron, 22)
      B.box(0, 2.923, 0, 5.294, 0.062, 0.194, C.brass, M.brass)
    })
    pivot(G, 0, 0, z, k === 1 ? 0 : PI, () => {
      for (let i = 0; i < 16; i++) {
        const point = (j, base) => [
          2.58 * Math.sin((j / 16 - 0.5) * PI),
          2.858 + (base ? 0 : 0.77 * Math.cos((j / 16 - 0.5) * PI)),
          0,
        ]
        G.quad(point(i, true), point(i + 1, true), point(i + 1), point(i), C.sky, M.pane, 0.421, 0.79)
      }
    })
  }
  patch(
    B,
    22,
    1,
    (s, t) => {
      const a = PI * (s - 0.5),
        x = Math.sin(a),
        y = Math.cos(a)
      return [
        [x * 2.598, 2.882 + 0.789 * y, (t - 0.5) * 3.267],
        [x * 0.789, y * 2.598, 0],
        s * 5.86,
        t * 3.267,
      ]
    },
    navy,
    M.awning,
  )
  for (let i = 0; i < 3; i++)
    arc(B, 0, 2.902, (i - 1) * 1.629, 2.593, 0.794, 0.061, 0.077, -PI * 0.5, PI * 0.5, C.brass, M.brass, 22)
  for (let i = 0; i <= 22; i += 2) {
    let t = (PI * i) / 22 - PI * 0.5
    B.box(2.602 * Math.sin(t), 2.881 + 0.797 * Math.cos(t), 0, 0.024, 0.021, 3.304, C.copper, M.brass)
  }
  for (let x of [-2.31, 2.31]) {
    B.box(x, 2.815, 0, 0.231, 0.187, 2.941, denim, M.iron)
    B.box(x, 2.756, 0, 0.183, 0.043, 2.887, C.brass, M.brass)
    pivot(B, x + Math.sign(x) * 0.293, 0, 0, Math.sign(x) * PI * 0.5, () => {
      framePrint(B, 0, 2.827, 0, 2.086, 0.51, 'books', false, ink, 0.043, 0.1)
    })
  }
  warmLight(B, 0, 2.84, 0.053, 0.221, navy)
  B.tube(0, 2.982, 0.053, 0.021, 0.703, C.brass, M.brass, 7)
}
function sale(B, T, F, r) {
  B.block(-1.028, 0.497, 1.089, 2.587, 0.994, 0.806)
  B.box(-1.029, 0.412, 1.106, 2.481, 0.821, 0.57, ink, M.wood)
  B.box(-1.024, 0.914, 1.097, 2.595, 0.077, 0.793, C.teak, M.wood)
  B.box(-1.024, 0.843, 1.111, 2.549, 0.066, 0.672, C.brass, M.brass)
  B.box(-1.024, 0.087, 1.097, 2.529, 0.173, 0.683, navy, M.iron)
  for (let j = -1; j <= 1; j++)
    panel(B, -1.013 + j * 0.807, 0.489, 1.399, 0.786, 0.569, denim, navy, M.wood)
  // Well-read return tray, parcels and a folded envelope.
  for (let k of [-1, 0, 1]) {
    stacking(
      T,
      -1.656 + k * 0.287,
      0.955,
      1.247 + r.alt() * 0.036,
      r,
      Math.floor(r() * 3) + 2,
      1.245,
      1 + k,
    )
  }
  for (let k of [-1, 0, 1]) {
    let x = -1.733 + k * 0.231
    let id = 4 + k
    T.box(x, 1.104, 0.89, 0.211, 0.292, 0.082, cloths[id], M.lace)
    bill(T, x, 1.128, 0.992, 0.216, 0.324, 'book' + id, 0.132)
  }
  libraryLamp(T, -0.527, 0.955, 0.871)
  chime(T, -0.129, 0.953, 1.292)
  stacking(T, -0.192, 0.955, 0.894, r, 3, 0.918, 2)
  pivot(T, -0.612, 0.955, 1.311, 0.174, () => {
    papers(T, 0, 0, 0, 'daily', 0.26, 0.307, 0.009)
    T.box(0.134, 0.022, 0, 0.011, 0.014, 0.229, C.brass, M.brass)
  })
  // Open pages curl partway towards the binding.
  pivot(F, -1.101, 0.956, 1.262, -0.164, () => {
    for (let k of [-1, 1]) {
      F.box(0.081 * k, 0.005, 0, 0.163, 0.009, 0.263, 0x81412d, M.lace)
      F.box(0.082 * k, 0.019, 0, 0.156, 0.023, 0.259, C.warm, M.paper)
      patch(
        F,
        6,
        1,
        (s, t) => {
          let x = s * 0.164 * k,
            h = 0.035 + 0.024 * Math.sin(s * PI)
          return [[x, h, (0.5 - t) * 0.261], [-0.461 * k * Math.cos(s * PI), 1, 0], s * 0.166, t * 0.261]
        },
        C.cream,
        M.paper,
      )
      for (let i = 0; i < 15; i++) {
        let z = 0.089 - i * 0.013
        for (let j = 0; j < 4; j++) {
          if (i === 14 && j > 1) continue
          const pos = (u) => [
            k * (0.022 + u * 0.031),
            0.0362 + 0.024 * Math.sin((PI * (0.022 + u * 0.031)) / 0.164),
            z,
          ]
          F.beam(pos(j), pos(j + 1), 0.00181, C.brown, M.flat)
        }
      }
    }
  })
}
// Each side has a full bookcase. Every book is in real shelf space,
// including the side of the case that faces the rail platform.
function volumeWall(B, T, x, z, width, r, angle, offset, rows = 5) {
  pivot(B, x, 0, z, angle, () => {
    B.box(0, 0.296, 0.111, width, 0.591, 0.32, navy, M.wood)
    B.block(0, 0.294, 0.111, width, 0.589, 0.32)
    for (let k of [-1, 1]) panel(B, k * width * 0.241, 0.331, 0.265, width * 0.473, 0.432, denim, ink)
    B.box(0, 0.601, 0.121, width + 0.034, 0.068, 0.392, nut, M.wood)
    B.box(0, 0.046, 0.124, width + 0.039, 0.096, 0.394, ink, M.iron)
    B.box(0, 0.817 + 0.343 * rows, 0.142, width + 0.062, 0.078, 0.407, C.teak, M.wood)
    B.box(0, 0.749 + 0.343 * rows, 0.241, width - 0.01, 0.037, 0.086, C.lamp, M.lamp)
  })
  const u = [B.x, B.y, B.z, Math.atan2(B.b, B.a)]
  const next = B.point(x, 0, z)
  for (let Q of [B, T]) Q.origin(...next, u[3] + angle)
  shelves(B, T, 0, 0.618, 0, width, rows, r, offset)
  for (let Q of [B, T]) Q.origin(...u)
}
export function mariner({ body: B, goods: T, fine: F, trim: D, panes: G }) {
  const r = seedling(1723)
  for (let Q of [B, T, F, D, G]) Q.origin(...counters.mariner)
  port(B, D, G)
  sale(B, T, F, r)
  for (let k of [-1, 1]) volumeWall(B, T, k * 2.326, 0, 2.419, r, k * PI * 0.5, k + 3)
  for (let k of [-1, 0, 1]) volumeWall(B, T, k * 1.434, -1.316, 1.413, r, 0, k + 5)
  for (let k of [-1, 0, 1])
    pivot(B, k * 1.44, 0, -1.369, PI, () => {
      panel(B, 0, 1.29, 0.06, 1.421, 2.486, navy, ink)
      framePrint(
        B,
        0,
        1.417,
        0.151,
        1.016,
        1.543,
        ['portrait', 'book3', 'visit'][k + 1],
        false,
        C.oak,
        0.042,
        0.057,
      )
    })
  // Low table of atlas reprints on the right of the entrance.
  B.block(2.016, 0.521, 0.691, 0.804, 1.049, 1.622)
  B.box(1.987, 0.421, 0.691, 0.67, 0.847, 1.493, navy, M.wood)
  B.box(1.987, 0.855, 0.691, 0.799, 0.071, 1.589, C.teak, M.wood)
  B.box(1.987, 0.113, 0.691, 0.696, 0.104, 1.521, ink, M.iron)
  panel(B, 1.98, 0.473, 1.434, 0.628, 0.631, denim, ink)
  for (let k = 0; k < 5; k++) {
    stacking(T, 1.989 + r.alt() * 0.08, 0.891, 0.129 + 0.289 * k, r, 2 + Math.floor(r() * 7), 0.877, k)
  }
  pivot(B, 2.213, 0, 0, -0.5 * PI, () => {
    for (let k of [-1, 1])
      framePrint(
        B,
        0.512 * k,
        1.753,
        0.023,
        0.756,
        1.132,
        k > 0 ? 'book3' : 'book5',
        false,
        ink,
        0.026,
        0.063,
      )
  })
  // The interior face is covered by framed broadsides.
  pivot(B, -2.251, 0, 0, 0.5 * PI, () => {
    for (let k of [-1, 1])
      framePrint(
        B,
        k * 0.526,
        1.533,
        0.037,
        0.882,
        1.323,
        k > 0 ? 'book7' : 'book1',
        false,
        ink,
        0.031,
        0.077,
      )
  })
}
