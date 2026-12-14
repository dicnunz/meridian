import {
  W,
  H,
  D,
  hash,
  pivot,
  pipe,
  pathOf,
  patch,
  turned,
  jewel,
  disc,
  circle,
  mat,
  M,
  paints,
  fabric,
  timber,
  library,
  enamel,
  vines,
  both,
  ink,
  coal,
  ivory,
  cream,
  frost,
  linen,
  slate,
  umber,
  white,
  wood,
  light,
  gilt,
  pine,
  cherry,
  sage,
  ash,
} from './set.js'
import { canvas, portal, pendant, floorLamp, plant, door, objectPot, books } from './art.js'
import {
  legs,
  table,
  bistro,
  chair,
  couch,
  bed,
  bureau,
  shelves,
  bookshelf,
  looseBooks,
  computer,
  clock,
  cup,
  fruit,
} from './furnishing.js'
const { PI, sin, cos, round, floor, min, max, sqrt, abs } = Math,
  tau = PI * 2

import { strip } from './offices.js'
function drum(B, x, y, z, k) {
  let col = k % 2 ? pine : 0xa8472d
  B.tube(x, y, z, 0.273, 0.864, col, M.paint, 21)
  for (let i = 0; i < 4; i++) B.tube(x, y + 0.019 + 0.264 * i, z, 0.289, 0.032, coal, M.iron, 22)
  B.tube(x, y + 0.331, z, 0.274, 0.173, cream, M.paint, 24)
  B.tube(x + 0.147, y + 0.864, z, 0.039, 0.028, gilt, M.brass, 9)
}
function cask(B, x, y, z) {
  turned(
    B,
    x,
    y,
    z,
    [
      [0.317, 0],
      [0.356, 0.192],
      [0.374, 0.491],
      [0.338, 0.742],
      [0.299, 0.932],
    ],
    B.slats,
    mat.oak,
    20,
  )
  B.tube(x, y + 0.911, z, 0.299, 0.021, ash, mat.oak, 19)
  for (let [v, r] of [
    [0.054, 0.337],
    [0.286, 0.374],
    [0.589, 0.369],
    [0.818, 0.337],
  ])
    B.tube(x, y + v, z, r, 0.047, slate, M.iron, 21)
  B.tube(x, y + 0.429, z, 0.379, 0.031, gilt, M.brass, 21)
}
function crate(B, x, y, z, w, d, h, k) {
  const c = B.pick(timber, 711 + k)
  B.box(x, y + h * 0.5, z, w, h, d, c, mat.oak)
  const col = k % 2 ? ash : 0xb6804c
  for (let u of both) {
    B.box(x + u * (w * 0.5 - 0.041), y + h * 0.5, z, 0.084, h + 0.037, d + 0.058, col, mat.oak)
    B.box(x, y + h * 0.5 + u * (h * 0.5 - 0.027), z + 0.5 * d, w, 0.077, 0.039, col, mat.oak)
  }
  if (k % 3)
    B.beam(
      [x - w * 0.5 + 0.043, y + 0.03, z + d * 0.5 + 0.024],
      [x + w * 0.5 - 0.037, y + h - 0.029, z + d * 0.5 + 0.024],
      0.078,
      col,
      mat.oak,
    )
  else B.box(x + 0.049, y + 0.554 * h, z + d * 0.5 + 0.014, w * 0.451, h * 0.324, 0.017, ivory, mat.print)
}
function lathe(B) {
  for (let s of both) B.box(0.721 * s, 0.367, 0, 0.417, 0.721, 0.683, pine, M.paint)
  B.box(0, 0.712, 0, 2.067, 0.266, 0.691, pine, M.paint)
  B.box(0.098, 0.892, 0, 1.359, 0.089, 0.574, slate, M.iron)
  B.box(-0.718, 1.141, 0, 0.46, 0.738, 0.548, pine, M.paint)
  B.tube(-0.728, 1.382, 0.026, 0.221, 0.216, coal, M.iron, 13)
  pipe(
    B,
    [
      [-0.543, 1.249, 0],
      [0.768, 1.249, 0],
    ],
    0.086,
    0xa9ac9d,
    M.steel,
    17,
  )
  pipe(
    B,
    [
      [-0.481, 1.249, 0],
      [-0.216, 1.249, 0],
    ],
    0.198,
    slate,
    M.iron,
    13,
  )
  B.box(0.814, 1.116, 0, 0.249, 0.482, 0.371, cherry, M.paint)
  B.box(0.177, 0.978, 0.145, 0.531, 0.195, 0.42, 0x5f6e65, M.iron)
  for (let x of [-0.758, 0.193, 0.832]) {
    disc(B, x, 0.768, 0.365, 0.126, gilt, M.brass, 15)
    disc(B, x, 0.768, 0.388, 0.071, coal, M.iron, 15)
  }
}
function toolWall(B) {
  B.box(0, 1.638, 0.101, 2.934, 1.551, 0.042, 0x5b7169, M.paint)
  B.frame(0, 1.638, 0.13, 2.956, 1.566, 0.072, 0.066, slate, M.iron)
  for (let i = 0; i < 15; i++) {
    let s = i % 5 !== 3,
      j = i % 3 === 0
    let x = -1.288 + i * 0.183,
      h = 0.248 + 0.277 * hash(211, 756, i)
    for (let k = 0; k < 2; k++) {
      let y = 1.517 + k * 0.654
      B.box(x, y - 0.43 * h, 0.197, 0.043, h, 0.029, j ? ivory : gilt, M.iron)
      if (s) B.box(x, y, 0.197, 0.152, 0.072, 0.037, coal, M.iron)
      else disc(B, x, y, 0.197, 0.065, 0xc8d2bf, M.paint, 9)
      B.box(x, y - 0.791 * h, 0.196, 0.07, 0.214 * h, 0.051, i % 2 ? cherry : umber, mat.oak)
    }
  }
}
function pallet(B, x, z) {
  for (let i of [-1, 0, 1]) B.box(x + i * 0.638, 0.053, z, 0.137, 0.106, 0.813, B.slats, mat.oak)
  for (let i = 0; i < 5; i++) B.box(x, 0.128, z - 0.342 + 0.171 * i, 1.522, 0.049, 0.134, ash, mat.oak)
}
export function depot(B) {
  const k = B.id - 36
  B.edge(0, 0, 0, () => {
    if (k === 1) toolWall(B)
    else if (k === 0 || k === 2) portal(B, -0.066, 2.141, 0.127, 2.188, 1.012, k === 2)
    else for (let j of both) B.box(1.04 * j, 1.649, 0.169, 0.211, 3.29, 0.177, cherry, M.paint)
  })
  B.edge(1, 0, 0, () => door(B, 0, 0.15, B.trim))
  B.edge(2, 0, 0, () => {
    if (k === 3) toolWall(B)
    else portal(B, -0.143, 1.992, 0.151, 1.736, 1.51, false)
  })
  B.at(5, 0, 0, -3.606, () => {
    if (k === 1) {
      bureau(B, 0, 0.063, 2.998, 0.912, 0.693, slate, 3, 5, true)
      for (let s of both) B.box(s * 0.874, 1.051, 0.0, 0.564, 0.294, 0.271, cherry, M.paint)
      for (let i = 0; i < 3; i++) B.tube(-0.286 + i * 0.193, 0.912, 0.14, 0.086, 0.374, sage, M.paint)
    } else if (k === 0) {
      for (let i = 0; i < 4; i++) {
        let x = (i - 1.5) * 0.788
        cask(B, x, 0, 0)
        if (i !== 1) cask(B, x, 0.936, 0)
      }
    } else if (k === 2) {
      for (let i = -2; i <= 2; i++) {
        drum(B, i * 0.65, 0, 0, i + 2)
        if (i % 2 === 0) drum(B, i * 0.65, 0.866, 0.0, i + 1)
      }
    } else {
      for (let s of both)
        shelves(B, 0.791 * s, 0, 1.518, 3, 2.636, 0x4a6065, (a, b, y, z, j) => {
          for (let i of both) crate(B, i * 0.332, y + 0.016, 0.073, 0.576, 0.364, 0.616, j + 7 + i)
        })
    }
  })
  B.at(6, 0, 0, -2.191, () => {
    if (k === 1 || k === 2) strip(B, 0, 2.672, 0.014, 2.415, true)
    else for (let s of both) pendant(B, 0.756 * s, 2.487, -0.052, 0.277, 1)
    if (k === 1) lathe(B)
    else if (k === 2) {
      B.box(-0.724, 1.037, -0.087, 1.014, 2.043, 0.741, 0x3f514e, M.paint)
      B.box(-0.724, 1.348, 0.298, 0.761, 0.511, 0.037, slate, M.iron)
      for (let i = -1; i <= 1; i++) {
        disc(B, -0.73 + i * 0.209, 1.438, 0.328, 0.085, ivory, M.paint, 14)
        disc(B, -0.73 + i * 0.209, 1.225, 0.328, 0.045, i ? gilt : cherry, mat.lit, 10)
        pipe(
          B,
          [
            [-0.743 + i * 0.215, 1.98, 0.0],
            [-0.743 + i * 0.215, 2.388, 0.0],
            [-0.743 + i * 0.215, 2.622, -0.356],
            [-0.743 + i * 0.215, 2.622, -1.785],
          ],
          0.065,
          0xab673a,
          M.copper,
          11,
        )
      }
      for (let i = 0; i < 3; i++) {
        const x = 0.428 + 0.421 * i
        B.tube(x, 0, 0.0, 0.169, 1.512, i % 2 ? ivory : pine, M.paint, 13)
        B.tube(x, 1.504, 0.0, 0.169, 0.131, slate, M.iron, 13, 0.023)
        B.box(x, 1.67, 0, 0.112, 0.046, 0.051, cherry, M.paint)
      }
    } else {
      pallet(B, -0.726, 0.027)
      for (let i of [-1, 1]) {
        if (k === 0) cask(B, -0.716 + 0.368 * i, 0.156, 0)
        else crate(B, -0.716 + 0.368 * i, 0.166, 0, 0.673, 0.689, 0.716, i + 4)
      }
      if (k === 3) crate(B, -0.631, 0.913, 0, 0.894, 0.639, 0.666, 3)
      else table(B, 0.971, -0.096, 1.027, 0.911, 0.648, umber)
    }
  })
  B.at(7, 0.0, 0, -0.717, () => {
    if (k === 1) {
      chair(B, -0.682, 0, 0.461, cherry)
      crate(B, 0.849, 0.027, 0, 0.989, 0.57, 0.539, 4)
      crate(B, 1.013, 0.606, 0.0, 0.703, 0.443, 0.465, 7)
    } else if (k === 3) {
      pallet(B, 0.911, 0)
      drum(B, 0.569, 0.156, 0.0, 1)
      drum(B, 1.265, 0.156, 0.0, 2)
    } else {
      for (let i = 0; i < 3; i++) crate(B, -1.219 + 0.634 * i, 0.018, 0, 0.571, 0.476, 0.574, i)
      if (!k) cask(B, 1.157, 0, 0)
    }
  })
}
