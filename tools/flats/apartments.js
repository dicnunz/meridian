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

function living(B, v) {
  const x = [-0.134, 0.318, 0, -0.334][v]
  B.edge(0, 0, 0, () => {
    if (v === 0) canvas(B, x, 1.714, 0.074, 1.86, 1.065, 72)
    else if (v === 1) {
      for (let i of both) canvas(B, x + i * 0.456, 1.836, 0.077, 0.842, 1.317, i + 16)
    } else if (v === 2) portal(B, -0.364, 1.876, 0.081, 1.832, 1.579, true)
    else {
      canvas(B, x, 1.753, 0.09, 1.361, 1.144, 861)
      clock(B, 1.057, 2.114, 0.068, 0.237)
    }
  })
  B.edge(1, 0, 0, () =>
    v < 2 ? portal(B, -0.163, 1.671, 0.074, 1.621, 1.626, !v) : door(B, -0.123, 0.092, B.slats),
  )
  B.edge(2, 0.23, 0, () => {
    if (v === 2) canvas(B, 0.29, 1.658, 0.098, 1.441, 0.852, 352)
    else if (v === 3) portal(B, 0, 1.639, 0.081, 1.531, 1.632, false)
    else door(B, 0, 0.09, B.trim)
  })
  B.at(5, x, 0, -3.612, () => {
    if (v === 2) {
      couch(B, -0.418, 0, 0, 2, B.soft, 1)
      bookshelf(B, 1.157, -0.134, 0.957, 2.614, 6)
    } else {
      couch(B, 0, 0, 0, 3, B.soft, v)
      floorLamp(B, v === 1 ? -1.694 : 1.416, 0.014, 0.206, 0xedc477)
      if (v === 0) plant(B, -1.381, 0, 0.142, 1.758, 73)
      else if (v === 3) plant(B, 1.702, 0.0, 0.214, 1.076, 17)
    }
  })
  B.at(6, 0, 0, -2.304, () => {
    if (v !== 2) pendant(B, x + 0.146, v === 1 ? 2.38 : 2.623, 0, 0.292, v % 3)
    else {
      pendant(B, -0.529, 2.516, -0.098, 0.143, 0)
      pendant(B, -0.188, 2.691, 0.101, 0.147, 0)
      pendant(B, 0.182, 2.429, -0.02, 0.164, 0)
    }
    const h = v === 1 ? 0.536 : 0.463
    if (v === 1) {
      bistro(B, 0.117, 0.178, 0.447, h, 0xdebe8a)
      couch(B, -1.231, -0.018, 1.149, 1, umber, 0)
      fruit(B, 0.092, h, 0.172, pine)
    } else {
      table(B, x, 0, v === 0 ? 1.567 : 1.263, h, 0.612, B.slats)
      looseBooks(B, x + 0.29, h, 0, 3, 7)
      cup(B, x + 0.193, h + 0.132, 0.04, 0.133)
      if (v === 2) plant(B, x - 0.372, h, 0.013, 0.551, 28)
      else fruit(B, x - 0.293, h, -0.038)
      if (v === 0) couch(B, 1.174, 0.357, -1.174, 1, 0xb86741, 2)
      else if (v === 2) floorLamp(B, -1.475, 0, -0.273, 0xfcc385)
      else couch(B, -1.36, 0.179, 0.976, 1, pine, 0)
    }
  })
  B.at(7, 0, 0, -0.644, () => {
    if (v === 0) {
      bistro(B, -1.158, 0.036, 0.336, 0.76, B.trim)
      floorLamp(B, -1.115, 0.76, 0.034, cream, true)
      chair(B, -0.608, -0.238, -1.817, umber)
    } else if (v === 1) {
      plant(B, 1.211, 0, 0, 1.83, 8)
      bureau(B, -0.827, -0.018, 1.183, 0.655, 0.394, B.slats, 2, 2)
      looseBooks(B, -0.629, 0.655, 0, 3, 3)
      objectPot(B, -1.136, 0.655, 0.013, 0.454, ivory)
    } else if (v === 2) {
      couch(B, 0.831, -0.436, -2.405, 1, 0x993930, 0)
      plant(B, -1.245, 0, 0.0, 1.294, 5)
    } else {
      bistro(B, 1.188, 0.094, 0.359, 0.916, slate)
      plant(B, 1.136, 0.916, 0.113, 1.001, 48)
      cup(B, 1.33, 0.916, 0.244, 0.162)
    }
  })
}
function sleeping(B, v) {
  const head = [-0.252, 0.46, -0.554, 0.278][v]
  const twin = v === 2 || v === 1
  B.edge(0, 0, 0, () => {
    if (v === 0) portal(B, head, 1.994, 0.091, 1.762, 1.393, false)
    else if (v === 1) canvas(B, head, 1.923, 0.074, 1.367, 1.12, 246)
    else if (v === 2) {
      canvas(B, -0.478, 1.996, 0.071, 1.514, 1.11, 535)
      clock(B, 0.658, 2.329, 0.096, 0.249)
    } else {
      for (let i = -1; i < 2; i++)
        canvas(B, head + i * 0.57, 1.991 - 0.142 * abs(i), 0.082, 0.53, 0.773, 628 + i)
    }
  })
  for (let i of [1, 2])
    B.edge(i, -0.334, 0, () => {
      if (i === 1 + (v % 2)) door(B, 0, 0.09, B.slats)
      else if (v) portal(B, 0.309, 1.632, 0.1, 1.7, 1.614, v === 2)
      else canvas(B, 0.3, 1.837, 0.077, 0.874, 1.267, 65)
    })
  const h = 0.686
  B.at(5, 0, 0, -3.532, () => {
    bed(B, head, 0.566, twin, B.slats, B.soft)
    const s = head > 0 ? -1 : 1
    const x = head + s * (twin ? 0.89 : 1.209)
    bureau(B, x, 0, 0.546, h, 0.471, B.trim, 3)
    floorLamp(B, x, h, -0.016, 0xe2bb76, true)
    cup(B, x + 0.168, h, 0.124, 0.091, sage)
    if (v === 0 || v === 3) plant(B, head - s * 1.184, 0, -0.078, 1.497, 4 + v)
    if (v === 1) bookshelf(B, -1.185, -0.295, 0.91, 2.343, 6)
    if (v === 2) bookshelf(B, 1.289, -0.287, 0.819, 2.64, 7)
  })
  B.at(6, 0, 0, -2.019, () => {
    pendant(B, -head * 0.71, 2.558, 0.088, v ? 0.23 : 0.188, v % 3)
    if (v === 2) chair(B, 1.14, 0.054, -0.76, B.soft)
    else if (v === 1) floorLamp(B, -1.186, 0, 0.227, ivory)
    else if (v === 3) {
      legs(B, 1.18, 0.394, 0.34, umber)
      B.cush(0.168, 0.429, 0.511, 1.25, 0.14, 0.437, B.soft)
    }
  })
  B.at(7, 0, 0, -0.715, () => {
    const x = head > 0 ? -1.152 : 1.167
    if (v % 2 === 0) {
      chair(B, -x, -0.144, 2.609, B.trim)
      bureau(B, x, 0, 1.069, 0.917, 0.458, B.trim, 4, 2)
      plant(B, x - 0.133, 0.917, 0.042, 0.651, 281)
      looseBooks(B, x + 0.238, 0.917, 0.121, 2, 12)
    } else {
      plant(B, x, 0, 0, 1.308 + v * 0.155, 502)
      bistro(B, -x, -0.067, 0.323, 0.786, B.trim)
      objectPot(B, -x - 0.064, 0.786, -0.053, 0.397, white)
    }
  })
}
function kitchen(B) {
  B.edge(0, 0, 0, () => {
    B.box(0, 1.478, 0.082, 3.582, 0.998, 0.066, pine, mat.tile)
    portal(B, 0.038, 1.723, 0.134, 1.394, 1.199, true)
    for (let s of both)
      B.put(s * 1.283, 1.731, 0.273, 0, () => {
        bureau(B, 0, 0, 0.921, 0.948, 0.366, ivory, 1, 2)
        B.box(0, 0.081, 0.14, 0.9, 0.022, 0.055, white, mat.lit)
        B.lamp(0, -0.133, 0.102, 0.438, 0xffdaa6, 0.182)
      })
  })
  B.edge(1, 0, 0, () => door(B, -0.33, 0.099, B.trim))
  B.edge(2, 0, 0, () => clock(B, 0, 1.971, 0.081, 0.254))
  B.at(5, 0, 0, -3.628, () => {
    bureau(B, 0, 0, 3.505, 0.961, 0.666, B.trim, 1, 6)
    B.box(0, 0.961, 0, 3.594, 0.09, 0.711, linen, mat.stone)
    B.box(-0.074, 1.013, 0, 0.741, 0.014, 0.418, slate, M.iron)
    pipe(
      B,
      [
        [-0.086, 1.004, -0.204],
        [-0.086, 1.341, -0.204],
        [-0.086, 1.368, -0.032],
        [-0.086, 1.256, -0.018],
      ],
      0.034,
      gilt,
      M.brass,
    )
    B.box(0.984, 1.044, 0, 0.672, 0.066, 0.386, coal, M.iron)
    B.tube(0.972, 1.071, 0, 0.155, 0.181, cherry, M.paint, 18)
    B.tube(0.972, 1.251, 0, 0.167, 0.028, gilt, M.brass, 18)
    for (let t of both) B.box(0.972 + t * 0.187, 1.214, 0, 0.086, 0.035, 0.081, coal, M.iron)
    B.tube(0.972, 1.276, 0, 0.04, 0.053, coal, M.paint, 9)
    for (let i = 0; i < 3; i++)
      objectPot(B, -1.506 + i * 0.225, 1.01, -0.107, 0.35 + hash(i, 978) * 0.121, i % 2 ? cream : ash, 1)
    plant(B, 1.538, 1.004, -0.043, 0.734, 74)
  })
  B.at(6, 0, 0, -2.068, () => {
    for (let t of both) pendant(B, t * 0.447, 2.269, 0, 0.243, 1)
    table(B, 0, 0, 1.792, 0.917, 0.764, cherry)
    fruit(B, -0.332, 0.917, 0.025, ivory)
    looseBooks(B, 0.426, 0.917, 0.0, 1)
    chair(B, -1.184, 0, PI * 0.5, pine)
    chair(B, 1.214, 0, -PI * 0.5, pine)
  })
  B.at(7, 0, 0, -0.814, () => {
    for (let i of both) chair(B, 0.425 * i, -0.245, PI + 0.132 * i, pine)
    plant(B, 1.428, 0, 0, 1.161, 39)
  })
}
function dining(B) {
  B.edge(0, 0, 0, () => {
    canvas(B, 0.267, 1.986, 0.089, 1.731, 1.31, 781)
    clock(B, -1.204, 2.331, 0.11, 0.268)
  })
  B.edge(1, 0, 0, () => portal(B, -0.117, 1.62, 0.11, 1.811, 1.683, false))
  B.edge(2, 0, 0, () => door(B, 0, 0.089, B.trim))
  B.at(5, 0, 0, -3.698, () => {
    bureau(B, 0.308, 0, 2.47, 0.976, 0.451, B.slats, 2, 4)
    for (let t of both) objectPot(B, 0.318 + t * 0.892, 0.976, 0.05, 0.426, t > 0 ? slate : cream)
    floorLamp(B, -1.286, 0, 0.316, 0xf1d8bf)
  })
  B.at(6, 0, 0, -2.183, () => {
    for (let t of both) {
      chair(B, 0.432 * t, -0.706, t * -0.079, pine)
      chair(B, 1.17 * t, 0.01, -PI * 0.5 * t, pine)
      pendant(B, t * 0.268, 2.329 + t * 0.168, 0.0, 0.201, 0)
    }
    table(B, 0, 0, 1.85, 0.793, 1.011, B.trim)
    B.box(0, 0.804, 0.0, 0.426, 0.011, 1.031, B.soft, mat.rug)
    objectPot(B, 0, 0.805, 0, 0.448, gilt)
    for (let u of both)
      for (let t of both) {
        B.tube(0.427 * u, 0.794, 0.299 * t, 0.121, 0.017, ivory, M.ceramic, 14, 0.146)
        B.tube(0.427 * u, 0.81, 0.299 * t, 0.09, 0.016, white, M.ceramic, 14, 0.121)
        cup(B, 0.594 * u, 0.794, 0.139 * t, 0.126, ivory)
      }
  })
  B.at(7, 0, 0, -1.259, () => {
    for (let t of both) chair(B, 0.433 * t, 0.015, PI + 0.127 * t, pine)
    plant(B, -1.324, 0, 0.55, 1.886, 131)
  })
}
function readingRoom(B, v) {
  let many = v === 3
  B.edge(0, 0, 0, () => {
    if (!many) canvas(B, v === 2 ? 0.331 : 0.627, 1.957, 0.096, 1.371, 1.154, v + 155)
  })
  B.edge(1, 0, 0, () => portal(B, -0.456, 1.788, 0.097, 1.671, 1.501, !!v))
  B.edge(2, 0, 0, () => door(B, 0.452, 0.099, B.trim))
  B.at(5, 0, 0, -3.765, () => {
    if (many) {
      for (let i = -1; i < 2; i++) bookshelf(B, i * 1.144, 0, 1.12, 2.774, 7)
    } else {
      bookshelf(B, -1.024, 0, 1.212, 2.538, 6)
      bureau(B, 0.611, 0.088, 1.832, 0.827, 0.503, B.trim, 2, 3)
      plant(B, 1.235, 0.827, 0.071, 1.109, 37)
      looseBooks(B, 0.411, 0.827, 0.16, 5, 4)
      if (v === 1) floorLamp(B, 0.002, 0.827, 0.13, light, true)
      else objectPot(B, 0.0, 0.827, 0.1, 0.372, slate)
    }
  })
  B.at(6, 0, 0, -2.16, () => {
    if (v !== 2) pendant(B, -0.204, 2.712, 0.04, 0.226, v % 3)
    if (many) {
      couch(B, -0.586, -0.182, 0.411, 1, B.soft)
      floorLamp(B, 0.168, 0, -0.541, 0xe5c080)
      bistro(B, 0.456, 0.247, 0.349, 0.597, ash)
      looseBooks(B, 0.464, 0.597, 0.24, 4, 5)
    } else if (v === 2) {
      for (let i = 0; i < 2; i++) pendant(B, i - 0.504, 2.562, 0.012, 0.29, 1)
      piano(B)
    } else {
      chair(B, 0.117, -0.594, -0.221, B.soft, true)
      table(B, -0.078, 0.247, 1.677, 0.798, 0.772, B.trim)
      bureau(B, -0.633, 0.238, 0.439, 0.704, 0.551, B.slats, 3)
      if (v) computer(B, -0.229, 0.8, 0.309, PI + 0.123, slate)
      else {
        floorLamp(B, -0.612, 0.798, 0.303, pine, true)
        books(B, -0.057, 0.211, 0.798, 0.494, 173, 0.225)
        B.box(0.001, 0.809, 0.156, 0.339, 0.019, 0.265, ivory, M.paper)
      }
      looseBooks(B, 0.465, 0.798, 0.253, 3, 9)
      cup(B, 0.244, 0.798, 0.111)
    }
  })
  B.at(7, 0, 0, -0.871, () => {
    if (many) couch(B, 0.978, 0.052, -1.737, 1, cherry, 2)
    else if (v === 2) plant(B, -1.044, 0, 0, 1.925, 319)
    else chair(B, -1.112, 0, 2.418, B.soft)
    if (v !== 3) floorLamp(B, 1.362, 0, -0.256, 0xf4cd87)
    else plant(B, -1.392, 0, 0, 1.238, 117)
  })
}
function piano(B) {
  B.put(0.197, 0, -0.089, -0.213, () => {
    B.box(0, 0.693, -0.127, 1.57, 1.372, 0.492, 0x30201c, mat.oak)
    B.box(0, 1.37, -0.132, 1.646, 0.066, 0.543, umber, mat.oak)
    B.box(0, 0.751, 0.202, 1.574, 0.107, 0.461, ink, mat.oak)
    B.frame(0, 1.112, 0.127, 1.461, 0.392, 0.034, 0.038, wood, mat.oak)
    B.box(0, 0.438, 0.142, 1.49, 0.033, 0.049, gilt, M.brass)
    for (let i = 0; i < 47; i++) {
      let x = (i - 23) * 0.031
      B.box(x, 0.819, 0.299, 0.029, 0.032, 0.248, linen, M.paint)
      if (![3, 6].includes(i % 7)) B.box(x + 0.016, 0.851, 0.244, 0.017, 0.041, 0.166, ink, M.paint)
    }
    for (let s of both) {
      B.box(s * 0.751, 0.361, 0.333, 0.076, 0.718, 0.071, umber, mat.oak)
      B.box(s * 0.173, 1.079, 0.195, 0.326, 0.412, 0.023, ivory, M.paper)
      for (let i = 0; i < 6; i++)
        B.box(s * 0.174, 1.198 - i * 0.047, 0.211, 0.256, 0.009, 0.011, coal, M.paint)
    }
    objectPot(B, -0.482, 1.413, -0.093, 0.372, cream)
    bistro(B, 0, 0.762, 0.253, 0.486, umber)
  })
}
function studio(B) {
  B.edge(0, 0, 0, () => {
    canvas(B, -0.526, 1.885, 0.071, 1.381, 1.126, 14)
    canvas(B, 0.821, 2.115, 0.084, 0.941, 0.829, 456)
    canvas(B, 1.068, 1.319, 0.071, 0.764, 0.692, 953)
  })
  B.edge(1, 0, 0, () => portal(B, -0.248, 1.584, 0.1, 1.85, 1.941, false))
  B.edge(2, 0, 0, () => door(B, 0.0, 0.102, B.trim))
  B.at(5, 0, 0, -3.712, () => {
    bureau(B, -0.416, 0, 2.143, 0.827, 0.502, cherry, 3, 3)
    for (let i = 0; i < 8; i++)
      objectPot(B, -1.237 + i * 0.211, 0.827, 0.038, 0.232 + hash(i, 862, 524) * 0.182, library[i], i % 2)
    plant(B, 1.192, 0, 0.253, 1.049, 23)
  })
  B.at(6, 0, 0, -2.126, () => {
    pendant(B, 0, 2.638, 0.046, 0.263, 2)
    B.put(0.351, 0, 0, -0.412, () => {
      for (let s of both) B.beam([s * 0.489, 0, 0.19], [s * 0.014, 2.396, -0.129], 0.061, B.slats, mat.oak)
      B.beam([0, 0, -0.717], [0, 2.003, -0.129], 0.064, B.slats, mat.oak)
      B.box(0, 0.884, 0.11, 1.197, 0.092, 0.156, ash, mat.oak)
      canvas(B, 0, 1.54, 0.105, 1.049, 1.222, 691)
    })
    chair(B, -0.677, 0.219, 1.634, sage)
    floorLamp(B, -1.197, 0, 0.267, 0xffebb7)
  })
  B.at(7, 0, 0, -0.781, () => {
    table(B, 0.749, 0.062, 1.193, 0.719, 0.591, wood)
    cup(B, 0.379, 0.719, 0.034, 0.218, pine)
    for (let i = 0; i < 7; i++)
      B.beam(
        [0.388, 0.788, 0.037],
        [0.313 + 0.161 * hash(i, 704), 1.181 - 0.176 * hash(i, 618), 0.072 * sin(i)],
        0.021,
        cherry,
        M.wood,
      )
    for (let i = 0; i < 4; i++)
      B.tube(0.599 + i * 0.163, 0.719, 0.114, 0.074, 0.113, library[i], M.paint, 11)
    plant(B, -1.192, 0.0, 0.043, 1.42, 24)
  })
}
function garden(B) {
  for (let side of [0, 1, 2])
    B.edge(side, 0, 0, () => {
      if (side === 0) portal(B, 0, 1.811, 0.107, 2.341, 1.715, false)
      else if (side === 1) portal(B, -0.168, 1.679, 0.092, 1.773, 1.612, true)
      else canvas(B, 0, 1.712, 0.11, 1.382, 1.111, 381)
    })
  B.at(5, 0, 0, -3.598, () => {
    for (let s of both) plant(B, 1.224 * s, 0, 0.0, 1.923 + 0.176 * s, 4 + s)
    table(B, 0, 0.0, 1.719, 0.765, 0.479, ash)
    for (let i = 0; i < 5; i++)
      plant(B, (i - 2) * 0.326, 0.765, 0.021, 0.492 + hash(12, i, 678) * 0.481, 204 + i)
  })
  B.at(6, 0, 0, -2.281, () => {
    pendant(B, -0.216, 2.682, 0.031, 0.178, 2)
    couch(B, 0.564, -0.066, -0.528, 2, cream)
    floorLamp(B, -1.195, 0, -0.251, light)
    bistro(B, -0.569, 0.233, 0.296, 0.598, B.slats)
    cup(B, -0.526, 0.598, 0.304, 0.136, B.trim)
  })
  B.at(7, 0, 0, -0.825, () => {
    for (let i of both) {
      plant(B, 1.29 * i, 0.011, 0.015, 1.463 + 0.343 * i, 83 + i)
      plant(B, 0.764 * i, 1.614, -0.268, 0.816, 62 + i)
      for (let t of both)
        B.beam([0.764 * i + t * 0.123, 1.714, -0.268], [0.764 * i, 3.241, -0.268], 0.013, gilt, M.brass)
    }
  })
}
export function apartment(B) {
  if (B.id < 4) living(B, B.id)
  else if (B.id < 8) sleeping(B, B.id - 4)
  else if (B.id === 8) kitchen(B)
  else if (B.id === 9) dining(B)
  else if (B.id < 14) readingRoom(B, B.id - 10)
  else if (B.id === 14) studio(B)
  else garden(B)
}
