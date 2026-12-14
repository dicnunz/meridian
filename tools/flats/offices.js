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

function lightwell(B, wall, n) {
  B.edge(wall, 0, 0, () => {
    for (let i = 0; i < n; i++)
      portal(B, (i - (n - 1) * 0.5) * (3.043 / n), 1.796, 0.081, 2.966 / n, 1.924, !!(B.id % 2))
    B.box(0, 2.852, 0.131, 3.096, 0.156, 0.183, B.trim, M.paint)
  })
}
export function strip(B, x, y, z, w, suspension = false) {
  const c = suspension ? slate : B.trim
  if (suspension) {
    for (let s of both) B.tube(x + w * 0.38 * s, y, z, 0.014, H - y, c, M.iron, 6)
  }
  B.box(x, y, z, w, 0.122, 0.263, c, M.iron)
  B.box(x, y - 0.061, z, w - 0.108, 0.033, 0.222, 0xe4f5ed, mat.lit)
  B.lamp(x, y - 0.163, z, 0.761 * w, 0xdff8f5, 0.32)
}
function reports(B, x, y, z, j, binders = false) {
  if (binders) {
    for (let i = 0; i < 5; i++) {
      let u = x + (i - 2) * 0.065
      B.box(
        u,
        y + 0.164,
        z,
        0.061,
        0.326,
        0.241,
        [slate, ivory, cherry, gilt, pine][(i + j) % 5],
        mat.cloth,
      )
      B.box(u, y + 0.211, z + 0.121, 0.044, 0.125, 0.005, frost, mat.paper)
      disc(B, u, y + 0.063, z + 0.124, 0.014, coal, M.flat, 9)
    }
  } else {
    for (let i = 0; i < 7; i++) {
      B.put(x + 0.016 * sin(i * 2.213), y + 0.013 * i, z, 0.098 * cos(i * 0.781), () => {
        B.box(0.0, 0.008, 0.0, 0.231, 0.013, 0.286, i % 3 ? linen : B.trim, mat.paper)
      })
    }
  }
}
function board(B, x, y, z, w, h, j, black = false) {
  let c = black ? 0x25423c : 0xe2e4df,
    f = black ? cream : pine
  B.box(x, y, z, w, h, 0.022, c, M.paint)
  B.frame(x, y, z + 0.02, w, h, 0.054, 0.041, slate, M.iron)
  let at = (u, v) => [x + (u - 0.5) * w, y + (v - 0.5) * h, z + 0.02]
  if (j % 2) {
    for (let i = 0; i < 12; i++) {
      let t = 0.766 - i * 0.047
      B.beam(at(0.071, t), at(0.153 + 0.314 * hash(i, j, 603), t), 0.011, f, M.flat)
    }
    for (let i = 0; i < 6; i++) {
      const a = 0.54 + 0.069 * i
      const v = 0.121 + hash(i, j, 582) * 0.299
      B.box(...at(a, v * 0.5 + 0.181), 0.036 * w, h * v, 0.004, i % 2 ? cherry : gilt, M.flat)
    }
    const P = (i) => at(0.521 + 0.018 * i, 0.586 + sin(i * 0.838) * 0.078 + 0.294 * hash(i, j, 24))
    for (let i = 0; i < 19; i++) B.beam(P(i), P(i + 1), 0.017, f, M.flat)
  } else {
    for (let i = 0; i < 4; i++)
      for (let k = 0; k < 3; k++) {
        if (i === 2 && k === 1) continue
        let a = 0.179 + 0.206 * i,
          v = 0.216 + 0.268 * k
        B.box(...at(a, v), w * 0.172, h * 0.227, 0.009, library[(i + k * 4 + j) % library.length], M.paper)
        for (let s = 0; s < 5; s++)
          B.box(
            ...at(a - 0.009, v + 0.067 - 0.035 * s),
            w * (0.072 + 0.058 * hash(i, s, 43)),
            0.012,
            0.012,
            linen,
            M.flat,
          )
        disc(B, ...at(a, v + 0.095), 0.013, ink, M.flat, 9)
      }
  }
  B.box(x + w * 0.228, y - h * 0.5, z + 0.077, w * 0.477, 0.027, 0.166, B.trim, M.paint)
  for (let i = 0; i < 3; i++)
    B.tube(
      x + w * (0.441 - 0.028 * i),
      y - h * 0.5 + 0.012,
      z + 0.086,
      0.013,
      0.107,
      library[3 + i],
      M.flat,
      8,
    )
}
function files(B, x, z, w, h, n) {
  shelves(B, x, z, w, n, h, B.trim, (a, b, y, z, j, clear) => {
    let m = floor((b - a) / 0.344)
    for (let i = 0; i < m; i++) reports(B, a + 0.175 + 0.345 * i, y, z, j + i, (i + j) % 3 !== 0)
  })
}
function planChest(B, x, z, w, k) {
  bureau(B, x, z, w, 1.417, 0.541, 0x97a19e, k, 2, true)
  for (let i = 0; i < 2; i++) {
    let u = x + 0.224 * (2 * i - 1)
    B.box(u, 1.557, z, 0.386, 0.283, 0.447, 0xaf8560, mat.paper)
    B.box(u, 1.649, z, 0.408, 0.044, 0.452, B.trim, M.paint)
    B.box(u, 1.554, z + 0.229, 0.212, 0.069, 0.009, frost, M.paper)
  }
}
function globe(B, x, y, z, r) {
  B.tube(x, y, z, r * 0.68, 0.057, B.trim, mat.oak, 14)
  B.tube(x, y + 0.037, z, 0.018, 0.181, gilt, M.brass, 11)
  let centre = y + r + 0.142
  jewel(B, x, centre, z, r, r, 0x356981, M.paint, 18, 12)
  for (let i = 0; i < 17; i++) {
    const a = 0.134 + i * 0.817,
      b = 0.693 * sin(i * 17.73 + 0.289)
    const u = sin(a) * cos(b) * r,
      v = cos(a) * cos(b) * r
    jewel(
      B,
      x + u * 0.889,
      centre + sin(b) * r * 0.894,
      z + v * 0.889,
      r * 0.276,
      r * 0.207,
      0x959d59,
      M.paint,
      7,
      5,
    )
  }
  const pts = []
  for (let i = 0; i <= 24; i++) {
    let a = (i * PI) / 12
    pts.push([x + sin(a) * r * 1.181, centre + cos(a) * r * 1.181, z])
  }
  pipe(B, pts, 0.017, gilt, M.brass)
}
function telephone(B, x, y, z) {
  B.cush(x, y + 0.059, z, 0.258, 0.119, 0.191, coal, M.paint, 0, 0, 0.024)
  B.cush(x, y + 0.147, z - 0.014, 0.267, 0.065, 0.081, ink, M.paint)
  for (let u of both) B.cush(x + 0.123 * u, y + 0.139, z - 0.014, 0.074, 0.093, 0.091, coal, M.paint)
  B.tube(x, y + 0.117, z + 0.057, 0.041, 0.013, cream, M.paint, 12)
}
function workers(B, v) {
  B.at(5, 0, 0, -3.613, () => {
    if (v === 0) {
      bureau(B, 0.0, 0.01, 2.475, 0.798, 0.461, cherry, 3, 3)
      globe(B, -0.74, 0.798, 0, 0.237)
      clock(B, 0.183, 1.927, -0.347, 0.426)
      reports(B, 0.74, 0.798, 0.054, 1, true)
      floorLamp(B, 1.501, 0.0, 0.027, B.ceiling)
    } else if (v === 1) {
      files(B, -1.042, 0, 1.123, 2.517, 6)
      planChest(B, 0.897, 0.126, 1.297, 3)
      plant(B, 0.012, 0.0, 0.156, 0.981, 27)
    } else if (v === 2) {
      bureau(B, 0, 0, 2.776, 0.835, 0.596, B.trim, 2, 5, true)
      for (let u of both) {
        computer(B, 0.719 * u, 0.835, -0.061, -0.144 * u, u > 0 ? frost : slate)
        reports(B, 1.144 * u, 0.835, 0.039, 1, true)
      }
      cup(B, 0.158, 0.839, 0.139)
      plant(B, -0.126, 0.836, -0.151, 0.717, 18)
    } else {
      files(B, 1.072, -0.118, 1.055, 2.353, 5)
      bureau(B, -0.662, 0.0, 1.739, 0.877, 0.571, slate, 3, 3, true)
      reports(B, -1.016, 0.877, 0.083, 2, true)
      objectPot(B, -0.18, 0.877, 0.052, 0.459, cream)
    }
  })
  B.at(6, 0, 0, -2.129, () => {
    if (v === 0) {
      pendant(B, 0.0, 2.546, 0.0, 0.234, 0)
      table(B, 0, 0.184, 2.287, 0.856, 0.831, B.slats)
      bureau(B, 0.81, 0.173, 0.534, 0.794, 0.567, B.trim, 4)
      computer(B, 0.417, 0.856, 0.348, PI - 0.315)
      telephone(B, -0.417, 0.856, 0.228)
      floorLamp(B, -0.805, 0.856, 0.298, pine, true)
      reports(B, -0.118, 0.856, 0.24, 2)
      chair(B, 0.226, -0.438, 0.014, B.soft, true)
    } else if (v === 2) {
      strip(B, 0.092, 2.657, -0.462, 2.188, true)
      chair(B, -0.716, -0.714, -2.823, coal, true)
      chair(B, 0.773, -0.623, 2.607, pine, true)
      table(B, 0.167, 0.472, 1.572, 0.826, 0.734, frost)
      computer(B, 0.126, 0.826, 0.296, 0.144, coal, true)
      reports(B, 0.637, 0.826, 0.596, 2)
      cup(B, -0.447, 0.826, 0.753, 0.144, cherry)
    } else {
      strip(B, 0, v === 1 ? 2.576 : 3.129, 0, 1.879, v === 1)
      chair(B, 0.192, -0.648, 0.214, slate, true)
      table(B, 0.131, 0.182, 2.026, 0.809, 0.756, B.trim)
      computer(B, 0.062, 0.809, 0.305, PI + 0.261, v === 3 ? ivory : coal, v === 3)
      reports(B, 0.821, 0.809, 0.219, 3, v === 3)
      reports(B, -0.539, 0.809, 0.255, 2)
      cup(B, -0.575, 0.901, 0.238, 0.161)
      floorLamp(B, -0.878, 0.809, 0.169, B.cove, true)
    }
  })
  B.at(7, 0, 0, -0.889, () => {
    if (v === 2) chair(B, 0.236, -0.144, PI - 0.124, slate, true)
    else chair(B, -0.365, -0.238, PI + 0.736, B.soft)
    if (v === 0 || v === 3) chair(B, 0.586, -0.147, PI - 0.335, B.soft)
    plant(B, v === 2 ? -1.3 : 1.248, 0.003, 0.05, 1.117 + v * 0.269, 155 + v)
  })
}
function meeting(B, v) {
  B.at(5, 0, 0, -3.648, () => {
    bureau(B, -0.022, 0, 2.929, 0.852, 0.512, slate, 1, 4, true)
    plant(B, -1.123, 0.852, 0.0, 0.974, 177)
    if (v === 4) globe(B, 1.136, 0.852, 0.0, 0.181)
    else {
      reports(B, 1.086, 0.852, -0.116, 2, true)
      reports(B, 0.721, 0.852, 0.082, 3)
    }
  })
  B.at(6, 0, 0, -2.138, () => {
    strip(B, -0.061, 2.782, -0.137, 2.079, true)
    table(B, 0, 0.0, 2.338, 0.793, 1.016, v === 4 ? ash : frost)
    for (let s of both) {
      chair(B, s * 1.381, 0, -s * PI * 0.5, coal, true)
      chair(B, 0.591 * s, -0.771, -s * 0.113, slate, true)
      reports(B, 0.438 * s, 0.793, 0.216, 3)
      cup(B, 0.731 * s, 0.793, -0.194, 0.146, sage)
    }
    if (v === 4) globe(B, 0.021, 0.793, -0.042, 0.222)
    else computer(B, 0.112, 0.793, -0.263, -0.341, ink)
  })
  B.at(7, 0, 0, -1.186, () => {
    for (let s of both) chair(B, 0.557 * s, -0.069, PI + s * 0.081, slate, true)
    plant(B, 1.368, 0, 0.681, 1.55, 342)
  })
}
function lab(B, v) {
  B.at(5, 0, 0, -3.573, () => {
    bureau(B, 0.0, 0, 3.401, 0.892, 0.718, slate, 2, 5, true)
    for (let i = 0; i < 9; i++) {
      let x = -1.47 + 0.369 * i
      if (v === 7 && i % 2 === 0) {
        B.box(x, 1.188, 0, 0.334, 0.591, 0.416, i % 4 === 0 ? ivory : 0x719687, M.paint)
        B.box(x, 1.242, 0.219, 0.276, 0.197, 0.022, 0x427e85, mat.picture)
        for (let k = 0; k < 4; k++)
          disc(
            B,
            x + (k - 1.5) * 0.062,
            1.068,
            0.222,
            0.026,
            k === 1 ? 0xe1ac72 : ink,
            k === 1 ? mat.lit : M.iron,
            9,
          )
      } else {
        B.tube(x, 0.895, 0.01, 0.092, 0.476, i % 3 ? 0x956036 : 0x24567a, M.paint, 13, 0.087)
        B.tube(x, 1.329, 0.01, 0.094, 0.061, slate, M.paint, 13)
        B.tube(x, 1.059, 0.01, 0.094, 0.124, cream, M.paint, 13)
      }
    }
  })
  B.at(6, 0, 0, -2.129, () => {
    strip(B, 0, 2.751, 0.044, 2.362, true)
    chair(B, -0.457, -0.638, 0.572, B.soft, true)
    table(B, 0.0, 0.114, 2.322, 0.941, 0.769, frost, slate)
    if (v === 6) {
      B.tube(-0.626, 0.942, 0.012, 0.149, 0.062, coal, M.iron, 9)
      B.tube(-0.626, 0.983, 0.012, 0.027, 1.191, gilt, M.brass, 11)
      B.beam([-0.653, 2.086, 0.019], [-0.132, 2.086, 0.019], 0.04, slate, M.iron)
      for (let i = 0; i < 5; i++) {
        const x = -0.606 + i * 0.114
        B.tube(x, 1.168, 0.017, 0.027, 0.918, cream, M.ceramic, 9)
        B.tube(x, 1.151, 0.017, 0.032, 0.372 + hash(i, 289, 5) * 0.378, library[5 + i], M.paint, 9)
      }
      for (let i = 0; i < 4; i++) objectPot(B, -0.768 + 0.198 * i, 0.945, 0.33, 0.278, pine, 1)
      computer(B, 0.682, 0.941, 0.112, -0.371, cream)
    } else {
      computer(B, -0.099, 0.941, 0.237, PI - 0.212, ivory, true)
      for (let i of both) B.box(0.911 * i, 1.177, 0.139, 0.323, 0.461, 0.363, slate, M.paint)
      reports(B, 0.922, 1.406, 0.15, 1, true)
      cup(B, -0.892, 1.411, 0.072, 0.166)
    }
  })
  B.at(7, 0, 0, -0.743, () => {
    chair(B, 0.566, -0.049, 2.824, slate, true)
    planChest(B, -1.026, 0, 1.272, 5)
  })
}
export function office(B) {
  const v = B.variant
  if (v === 2) lightwell(B, 0, 3)
  else
    B.edge(0, 0, 0, () => {
      if (v === 0) for (let s of both) canvas(B, 1.097 * s, 1.961, 0.076, 0.752, 0.961, 19 + s)
      else if (v === 1) canvas(B, 0.334, 2.153, 0.09, 1.372, 0.953, 237)
      else if (v === 3) board(B, -0.644, 2.087, 0.118, 1.862, 1.119, 3, false)
      else board(B, 0, 2.026, 0.114, 2.596, v >= 6 ? 0.914 : 1.364, v === 6 ? 1 : v, v === 4 || v === 6)
    })
  const side = 1 + (v % 2)
  lightwell(B, side, v === 0 ? 1 : 2)
  B.edge(3 - side, 0, 0, () => {
    door(B, 0.912, 0.108, B.trim)
    if (v === 4 || v === 6) board(B, -0.872, 1.768, 0.133, 1.483, 1.612, 5, false)
    else canvas(B, -0.761, 1.762, 0.121, 1.46, 0.947, 15 + v)
  })
  if (v <= 3) workers(B, v)
  else if (v <= 5) meeting(B, v)
  else lab(B, v)
}
