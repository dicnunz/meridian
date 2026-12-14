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
import {
  goods,
  storeRack,
  mannequin,
  flowers,
  coffee,
  lantern,
  standClock,
  textile,
  hat,
  cake,
  loaf,
  wine,
  camera,
} from './wares.js'
function bigWindow(B, k) {
  const clothes = k === 3 || k === 7
  const cold = k === 10 || k === 11
  B.edge(0, 0, 0, () => {
    if (k === 2) portal(B, 0, 2.059, 0.089, 2.923, 1.401, false)
    else if (k === 6) {
      for (let i = -2; i <= 2; i++) clock(B, i * 0.626, 2.389 - 0.201 * abs(i), 0.107, 0.256)
    } else if (k === 11)
      for (let j = 0; j < 4; j++) canvas(B, (j - 1.5) * 0.794, 2.004, 0.099, 0.661, 1.079, j * 13 + 1)
    else if (k === 7) {
      canvas(B, 0.642, 2.11, 0.117, 1.643, 1.217, 765)
      clock(B, 1.068, 1.169, 0.092, 0.219)
    } else if (k === 0) clock(B, 0, 2.161, 0.097, 0.323)
  })
  B.edge(1, 0, 0, () => {
    if (cold || k === 0) portal(B, 0, 1.754, 0.089, 1.434, 1.714, true)
    else if (k === 6) for (let i = -1; i < 2; i++) clock(B, 1.179 * i, 1.887, 0.106, 0.414)
    else for (let j of both) canvas(B, j * 0.634, 1.966, 0.092, 1.088, 0.927, 23 + j * 3 + k)
  })
  B.edge(2, 0, 0, () => {
    if (k === 2) portal(B, -0.095, 1.753, 0.127, 2.373, 1.748, true)
    else if (k === 6 || k === 3 || k === 8 || k === 0) {
      door(B, 0.373, 0.093, B.trim)
      if (k === 3 || k === 0) canvas(B, -0.839, 1.809, 0.127, 0.971, 1.334, 43 + k)
      else clock(B, -0.841, 2.228, 0.127, 0.286)
    } else if (k === 11 || k === 5 || k === 7) {
      for (let i = -1; i < 2; i++) {
        canvas(B, i * 1.119, 1.964, 0.121, 0.877, 1.323, 28 + i + k)
        if (k === 5) B.box(i * 1.119, 2.673, 0.164, 0.664, 0.054, 0.153, 0xffda99, mat.lit)
      }
    } else {
      portal(B, 0.956, 1.649, 0.117, 1.165, 1.362, k === 10)
      if (k === 1 || k === 9) door(B, -0.924, 0.104, B.trim)
      else canvas(B, -0.914, 1.749, 0.092, 1.137, 1.519, 731 + k)
    }
  })
  B.at(5, 0, 0, -3.728, () => {
    if (k === 6 || k === 11 || k === 2) {
      storeRack(B, k, 0, 0, 3.347, k === 6 ? 1.68 : 1.397, k === 2 || k === 11 ? 2 : 3, 942, true)
      return
    }
    if (k === 7) {
      storeRack(B, 7, -1.087, 0.0, 1.029, 2.796, 6, 511)
      mannequin(B, 0.229, 0.0, 0.146, 0.383, slate, 2)
      bureau(B, 1.094, 0.017, 0.798, 0.797, 0.449, wood, 3)
      plant(B, 1.061, 0.798, 0.0, 0.93, 321)
      return
    }
    const s = k === 0 ? 1.08 : 0.816
    const w = k === 0 ? 0.96 : 1.533
    const rows = k === 0 || k === 1 || k === 3 ? 6 : k === 8 ? 4 : 5
    for (let j of both)
      storeRack(B, k, j * s, 0, w, 2.612, rows, 17 + j * 3, !cold && k % 2 === 1 && k !== 5)
    if (k === 0) {
      bureau(B, 0.0, 0.0, 1.111, 1.016, 0.452, B.slats, 3, 2)
      looseBooks(B, 0.234, 1.016, 0.097, 5, 4)
      floorLamp(B, -0.244, 1.016, 0.055, 0xfbba77, true)
    }
  })
  B.at(6, 0, 0, -2.259, () => {
    if (cold) strip(B, 0, 2.742, 0.078, 2.34, true)
    else for (let s of both) pendant(B, 0.683 * s, 2.579 + (clothes ? 0.17 * s : 0), 0.012, 0.216, k % 3)
    if (k === 7 || k === 3) {
      if (k === 7) {
        B.put(-1.264, 0, 0.079, 1.401, () => storeRack(B, 3, 0, 0.0, 1.132, 1.813, 4, 121))
        mannequin(B, -0.087, 0, 0, 0.23, 0xb06837, 1)
      } else {
        mannequin(B, -1.133, 0, 0, 0.492, B.soft, 1)
        table(B, 0.412, 0.0, 1.857, 0.869, 0.794, B.trim)
        textile(B, -0.119, 0.869, 0.018, 0.478, 46)
        textile(B, 0.441, 0.869, -0.107, 0.482, 52)
        hat(B, 0.867, 0.869, 0.047, 0.198, 5)
      }
      return
    }
    if (k === 2) {
      for (let s of both) {
        plant(B, 1.248 * s, 0.0, 0, 1.956, 41 + s)
        bistro(B, 0.612 * s, 0, 0.31, 0.739 + 0.176 * s, B.trim)
        flowers(B, 0.611 * s, 0.739 + 0.176 * s, 0, 0.858, 555 + s)
      }
      return
    }
    if (k === 11) {
      for (let t of both) {
        B.put(0.893 * t, 0.0, 0.0, -t * 0.531, () => {
          for (let s of both) {
            B.beam([s * 0.397, 0, 0.092], [0.012 * s, 2.013, -0.09], 0.061, ash, mat.oak)
            B.box(0, 0.594, 0.061, 0.939, 0.052, 0.121, umber, mat.oak)
          }
          B.beam([0, 0, -0.548], [0, 1.639, -0.122], 0.063, ash, mat.oak)
          canvas(B, 0, 1.224, 0.036, 1.027, 1.311, t + 23)
        })
      }
      return
    }
    const mirrored = k % 2 === 0 ? -1 : 1
    let width = k === 9 ? 1.739 : 2.304
    bureau(B, -mirrored * 0.162, 0, width, 1.056, 0.621, B.trim, 2, 4)
    B.box(-mirrored * 0.162, 0.999, 0.339, width, 0.027, 0.061, gilt, M.brass)
    if (k === 9) {
      B.box(-0.625, 1.247, 0, 0.667, 0.396, 0.351, cherry, M.paint)
      B.box(-0.638, 1.462, 0, 0.693, 0.068, 0.406, slate, M.iron)
      for (let i = 0; i < 5; i++) {
        cup(B, -0.876 + i * 0.121, 1.491, 0.049, 0.096)
        disc(B, -0.871 + i * 0.117, 1.305, 0.188, 0.039, cream, M.paint, 12)
      }
      for (let s of both) coffee(B, 0.27 + 0.124 * s, 1.056, 0, 0.306, 27 + s)
      plant(B, 1.222, 0.0, 0.16, 1.939, 327)
    } else if (k === 5) {
      for (let j = -1; j < 2; j++) {
        lantern(B, -0.221 + 0.561 * j, 1.056, -0.04, 0.714 - 0.197 * abs(j), 4 + j)
      }
    } else {
      if (k === 0) books(B, -0.534, 0.211, 1.056, 0.0, 263)
      else if (k === 4) {
        cake(B, -0.386, 1.056, 0, 0.216, 5)
        loaf(B, 0.188, 1.056, 0.019, 0.151, 0)
      } else if (k === 6) {
        standClock(B, -0.368, 1.056, -0.053, 0.631, 6)
        standClock(B, 0.292, 1.056, 0.048, 0.501, 9)
      } else {
        for (let i = 0; i < 3; i++) goods(B, k, -0.448 + i * 0.446, 1.056, 0.0, 0.421, 761 + i)
      }
      B.box(-mirrored * 0.998, 1.136, 0, 0.346, 0.168, 0.278, slate, M.paint)
      B.box(-mirrored * 0.998, 1.282, -0.036, 0.28, 0.232, 0.167, ink, M.paint)
      B.box(-mirrored * 0.998, 1.314, 0.051, 0.241, 0.102, 0.021, 0x8ea290, mat.picture)
      if (k !== 6) floorLamp(B, mirrored * 1.258, 0, 0.139, B.cove)
    }
  })
  B.at(7, 0, 0, -0.81, () => {
    if (k === 7) {
      mannequin(B, 1.012, 0, 0.037, -0.31, B.soft, 3)
      bistro(B, -0.672, 0, 0.438, 0.934, B.trim)
      hat(B, -0.712, 0.934, 0.07, 0.28, 1)
      return
    }
    if (k === 3) {
      storeRack(B, 3, -0.753, 0, 1.461, 0.958, 2, 116)
      for (let i = 0; i < 7; i++) {
        const x = 0.38 + 0.173 * i,
          y = 0.453 + 0.747 * hash(i, 7617)
        B.tube(x, 0, 0, 0.099, y, fabric[i], mat.print, 14)
        B.tube(x, y, 0, 0.048, 0.042, cream, M.paint, 11)
      }
      return
    }
    if (k === 9) {
      bistro(B, -0.454, 0.0, 0.473, 0.765, B.slats)
      chair(B, -1.166, 0, 1.256, pine)
      chair(B, 0.197, 0.054, -1.302, pine)
      cup(B, -0.635, 0.765, 0.11, 0.141)
      cup(B, -0.222, 0.765, 0.019, 0.106, sage)
      fruit(B, -0.396, 0.765, -0.168)
      bistro(B, 1.141, 0, 0.33, 0.947, B.trim)
      plant(B, 1.141, 0.947, 0, 0.927, 32)
      return
    }
    const w = k === 4 ? 2.88 : 2.749,
      y = k === 2 ? 0.46 : 0.769
    table(B, 0, 0, w, y, 0.682, B.trim)
    if (k === 0) {
      for (let i = 0; i < 6; i++) {
        const x = -1.094 + 0.429 * i
        const n = 2 + (i % 3) * 2
        looseBooks(B, x, y, 0, n, i)
        if (i % 2 === 0)
          B.put(x, y + n * 0.042, 0.011, 0.196 * cos(i * 2.922), () =>
            canvas(B, 0, 0.241, 0, 0.339, 0.462, 831 + i),
          )
      }
      return
    }
    if (k === 2) {
      for (let j = -2; j <= 2; j++)
        flowers(B, 0.516 * j, y, 0.11 * sin(j), 0.721 + hash(j, 1212) * 0.643, 703 + j)
      for (let s of both) {
        B.tube(s * 0.727, 2.391, 0, 0.008, 0.856, slate, M.iron, 8)
        plant(B, s * 0.727, 1.748, 0, 0.979, 823 + s)
        for (let v of both)
          B.beam([s * 0.727 + 0.149 * v, 1.923, 0], [s * 0.727, 2.49, 0], 0.016, gilt, M.brass)
      }
      return
    }
    if (k === 4) {
      for (let i = 0; i < 6; i++) {
        B.put(-1.139 + i * 0.459, y, 0, 0.113 * sin(i), () => {
          B.tube(0, 0.008, 0.0, 0.176, 0.02, ivory, M.ceramic, 13)
          loaf(B, 0, 0.027, 0.013, 0.156, i + 113)
        })
      }
      for (let s of both) B.tube(s * 1.189, y, 0, 0.027, 0.688, gilt, M.brass, 9)
      B.box(0.0, y + 0.571, 0.0, 2.614, 0.069, 0.493, wood, mat.oak)
      for (let i = 0; i < 5; i++) cake(B, -1.049 + i * 0.517, y + 0.611, 0, 0.17, 12 + i)
      return
    }
    if (k === 11) {
      for (let j = 0; j < 4; j++) canvas(B, -0.927 + 0.616 * j, y + 0.357, 0.077, 0.566, 0.711, j + 55)
      return
    }
    const number = k === 1 ? 9 : k === 5 ? 4 : 5
    for (let i = 0; i < number; i++) {
      let x = ((i + 0.5 - number * 0.5) * 2.534) / number
      let h = 0.453 + 0.224 * hash(k, i, 375)
      B.put(x, y, -0.011, 0.369 * sin(i * 2.63), () => {
        B.tube(0.0, 0.005, 0.0, 0.197, 0.068, i % 2 ? gilt : B.slats, mat.oak, 13)
        if (k === 10) camera(B, 0, 0.077, 0.044, 0.279, i)
        else goods(B, k, 0, 0.075, 0.01, h, 95 + i)
      })
    }
  })
}
export function shop(B) {
  bigWindow(B, B.id - 24)
}
