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
const { PI, sin, cos, round, floor, min, max, sqrt, abs } = Math,
  tau = PI * 2

export function legs(B, w, h, d, c, t = 0.066, taper = 1) {
  for (let u of both)
    for (let v of both) {
      const x = u * w * 0.5,
        z = v * d * 0.5
      B.beam([x * taper, 0, z * taper], [x, h, z], t, c, mat.oak)
      B.tube(x * taper, 0.0, z * taper, t * 0.67, 0.047, gilt, M.brass, 8)
    }
}
export function table(B, x, z, w, h, d, top = wood, trim = umber) {
  B.put(x, 0, z, 0, () => {
    legs(B, w - 0.197, h - 0.048, d - 0.174, trim, 0.057, 1.106)
    B.box(0, h - 0.07, 0, w - 0.098, 0.078, d - 0.1, trim, mat.oak)
    B.box(0, h - 0.032, 0, w, 0.064, d, top, mat.oak)
    B.box(0, h - 0.048, 0, w + 0.005, 0.009, d + 0.007, gilt, M.brass)
  })
}
export function bistro(B, x, z, r, h, c) {
  B.tube(x, 0, z, 0.216, 0.048, B.trim, M.paint, 17, 0.176)
  B.tube(x, 0.034, z, 0.048, h - 0.034, gilt, M.brass, 14)
  B.tube(x, h - 0.062, z, r + 0.012, 0.049, B.trim, mat.oak, 31)
  B.tube(x, h - 0.019, z, r, 0.02, c, mat.stone, 32)
}
export function chair(B, x, z, a, c, office = false) {
  B.put(x, 0, z, a, () => {
    if (office) {
      B.tube(0, 0.045, 0, 0.044, 0.374, slate, M.iron, 7)
      for (let i = 0; i < 5; i++) {
        let u = sin((i * tau) / 5) * 0.272,
          v = cos((i * tau) / 5) * 0.272
        B.beam([0, 0.162, 0], [u, 0.082, v], 0.039, ink, M.iron)
        jewel(B, u, 0.051, v, 0.042, 0.051, coal, M.rubber, 7, 4)
      }
      B.beam([0, 0.24, 0], [0, 0.334, -0.228], 0.04, ink, M.iron)
      B.beam([0, 0.334, -0.228], [0, 0.947, -0.282], 0.062, coal, M.iron)
      B.cush(0, 0.848, -0.226, 0.534, 0.568, 0.118, c, mat.cloth, -0.112, 0, 0.052)
      for (let u of both) {
        B.box(0.262 * u, 0.539, 0.03, 0.035, 0.232, 0.04, ink, M.iron)
        B.cush(0.262 * u, 0.655, 0.03, 0.078, 0.067, 0.324, coal, M.paint)
      }
    } else {
      legs(B, 0.33, 0.41, 0.347, B.trim, 0.042, 1.223)
      for (let u of both)
        B.beam([u * 0.17, 0.41, -0.172], [u * 0.184, 0.893, -0.231], 0.045, B.trim, mat.oak)
      B.cush(0, 0.793, -0.206, 0.427, 0.221, 0.065, c, mat.cloth, -0.093)
      B.box(0, 0.89, -0.229, 0.447, 0.045, 0.064, B.trim, mat.oak)
    }
    B.cush(0, 0.432, 0.01, 0.479, 0.093, 0.447, c, mat.cloth, 0, 0, 0.037)
  })
}
export function couch(B, x, z, a, n, c, k = 0) {
  const w = n * 0.656 + 0.284
  B.put(x, 0, z, a, () => {
    legs(B, w - 0.313, 0.201, 0.541, B.trim, 0.073, 1.092)
    B.cush(0, 0.235, 0, w - 0.062, 0.215, 0.824, c)
    for (let s of both) B.cush(s * (w * 0.5 - 0.079), 0.468, 0, 0.163, 0.481, 0.824, c)
    for (let i = 0; i < n; i++) {
      let q = (i - (n - 1) * 0.5) * 0.646
      B.cush(q, 0.397, 0.049, 0.632, 0.172, 0.748, c)
      B.cush(q, 0.725, -0.292, 0.647, 0.697, 0.224, c, mat.cloth, -0.128)
      if (k === 1 || i === n - 1) {
        let tint = i === n - 1 ? cream : B.pick(fabric, 211)
        B.cush(
          q + 0.094,
          0.652,
          -0.096,
          0.362,
          0.367,
          0.156,
          tint,
          k ? mat.print : mat.cloth,
          -0.29,
          i % 2 ? 0.26 : -0.31,
        )
      }
    }
    if (k === 2) {
      B.cush(-w * 0.5 + 0.216, 0.542, 0.291, 0.354, 0.069, 0.357, ivory, mat.rug)
      B.cush(-w * 0.5 + 0.213, 0.339, 0.421, 0.361, 0.428, 0.059, ivory, mat.rug)
    }
  })
}
export function bed(B, x, z, twin, hue, quilt) {
  const w = twin ? 1.02 : 1.724
  B.put(x, 0, z, 0, () => {
    legs(B, w - 0.169, 0.327, 1.916, B.trim, 0.09)
    B.box(0, 0.282, 0, w, 0.212, 2.062, B.trim, mat.oak)
    B.cush(0, 0.614, -1.013, w + 0.079, 1.147, 0.138, hue, mat.cloth)
    B.frame(0, 0.724, -0.946, w + 0.118, 1.019, 0.063, 0.078, B.trim, mat.oak)
    B.cush(0, 0.469, 0.01, w, 0.228, 2.029, ivory)
    B.cush(0, 0.609, 0.292, w + 0.074, 0.123, 1.572, quilt, mat.rug)
    B.cush(0, 0.596, 0.869, w + 0.078, 0.21, 0.45, hue, mat.cloth)
    for (let u of twin ? [0] : both) {
      B.cush(u * 0.386, 0.774, -0.724, 0.689, 0.418, 0.184, frost, mat.cloth, -0.511, -u * 0.062)
      B.cush(u * 0.355, 0.739, -0.521, 0.581, 0.297, 0.157, cream, mat.cloth, -0.497, u * 0.113)
    }
  })
}
export function bureau(B, x, z, w, h, d, tone, n = 3, panels = 1, metal = false) {
  let mat0 = metal ? M.paint : mat.oak,
    solid = h - 0.113
  B.put(x, 0, z, 0, () => {
    B.box(0, 0.07, 0, w - 0.097, 0.122, d - 0.072, coal, mat0)
    B.box(0, 0.089 + solid * 0.5, 0, w, solid, d, tone, mat0)
    B.box(0, h - 0.032, 0, w + 0.058, 0.062, d + 0.065, metal ? B.stone : ash, metal ? mat.stone : mat.oak)
    for (let i = 0; i < n; i++)
      for (let j = 0; j < panels; j++) {
        let left = ((0.5 + j - panels * 0.5) * (w - 0.06)) / panels
        let y = 0.102 + ((0.5 + i) * (solid - 0.075)) / n
        const a = (w - 0.064) / panels - 0.026,
          b = (solid - 0.071) / n - 0.031
        B.box(left, y, d * 0.5 + 0.017, a, b, 0.041, tone, mat0)
        B.frame(left, y, d * 0.5 + 0.044, a - 0.016, b - 0.02, 0.02, 0.018, metal ? slate : B.slats, mat0)
        const v = y + b * (n === 1 ? 0.344 : 0.138)
        if (metal) B.box(left, v + 0.034, d * 0.5 + 0.059, 0.127, 0.037, 0.014, ivory, M.paint)
        B.box(left, v - 0.013, d * 0.5 + 0.071, min(a * 0.41, 0.132), 0.033, 0.041, gilt, M.brass)
      }
  })
}
export function shelves(B, x, z, w, rows, h, tone, fn, light = false, back = true) {
  const depth = 0.372
  B.put(x, 0, z, 0, () => {
    let pitch = (h - 0.163) / rows
    let base = 0.105
    if (back) B.box(0, h * 0.5, -depth * 0.5, w, 0.988 * h, 0.044, tone, mat.oak)
    for (let s of both) {
      B.box((w * 0.5 - 0.031) * s, h * 0.5, 0, 0.062, h, depth + 0.026, tone, mat.oak)
      B.box((w * 0.5 - 0.031) * s, h * 0.5, 0.207, 0.019, h - 0.07, 0.015, gilt, M.brass)
    }
    for (let j = 0; j <= rows; j++) {
      const u = base + j * pitch
      B.box(0, u - 0.021, 0, w, 0.045, depth, tone, mat.oak)
      if (light && j > 0) {
        B.box(0, u - 0.046, 0.106, w - 0.131, 0.017, 0.025, light === 1 ? 0xffdeac : 0xcceef6, mat.lit)
        B.lamp(0, u - 0.09, 0.169, 0.112 * w, 0xffe0aa, min(0.28, w * 0.25))
      }
      if (j < rows) fn(-w * 0.5 + 0.076, w * 0.5 - 0.076, u, 0, j, pitch - 0.058)
    }
    B.box(0, h - 0.034, 0, w + 0.089, 0.066, depth + 0.087, tone, mat.oak)
    B.box(0, h - 0.064, 0, w + 0.065, 0.018, depth + 0.091, gilt, M.brass)
    B.box(0, 0.047, 0, w, 0.089, depth, tone, mat.oak)
  })
}
export function bookshelf(B, x, z, w, h, rows, tidy = false) {
  shelves(B, x, z, w, rows, h, B.slats, (a, b, y, u, j, d) => {
    const all = tidy || j % 4 !== 1
    books(B, a, all ? b : b - 0.374, y, u, j * 116 + B.id, d * 0.983)
    if (!all) objectPot(B, b - 0.189, y, 0.029, 0.831 * d, cream, j % 3)
  })
}
export function looseBooks(B, x, y, z, n, m = 0) {
  for (let i = 0; i < n; i++)
    B.put(x + 0.035 * sin(8 * i + 0.785 * m), y + 0.042 * i, z, (hash(i, m, 83) - 0.51) * 0.923, () => {
      B.box(0, 0.025, 0, 0.298, 0.041, 0.213, library[(i + m) % library.length], mat.cloth)
      B.box(0.004, 0.025, 0.005, 0.276, 0.023, 0.211, linen, M.paper)
    })
}
export function computer(B, x, y, z, a, c = slate, twin = false) {
  B.put(x, y, z, a, () => {
    const count = twin ? 2 : 1
    for (let i = 0; i < count; i++) {
      const t = i - 0.5 * (count - 1)
      B.put(t * 0.637, 0, -0.017, -t * 0.466, () => {
        B.box(0, 0.018, 0.0, 0.231, 0.036, 0.146, c, M.iron)
        B.box(0, 0.192, -0.048, 0.056, 0.35, 0.039, c, M.iron)
        B.box(0, 0.341, 0, 0.637, 0.389, 0.057, c, M.paint)
        B.box(0, 0.341, 0.031, 0.596, 0.354, 0.011, 0x274f72, mat.picture)
        B.box(-0.037, 0.349, 0.042, 0.367, 0.235, 0.009, i ? 0xabcccb : ivory, mat.picture)
        for (let j = 0; j < 11; j++)
          B.box(
            -0.071,
            0.438 - 0.0179 * j,
            0.048,
            0.218 + 0.05 * sin(j * 2.1),
            0.009,
            0.006,
            slate,
            M.paper,
          )
        for (let j = 0; j < 4; j++)
          B.box(0.247, 0.477 - 0.043 * j, 0.045, 0.031, 0.026, 0.005, j ? cream : gilt, mat.picture)
      })
    }
    B.box(-0.03, 0.034, 0.271, 0.387, 0.049, 0.131, c, M.paint)
    for (let i = 0; i < 5; i++) B.box(-0.034, 0.062, 0.224 + 0.023 * i, 0.351, 0.012, 0.014, ink, M.iron)
    jewel(B, 0.236, 0.05, 0.243, 0.038, 0.026, c, M.paint, 9, 5)
    B.lamp(0, 0.375, 0.234, 0.133 * count, 0x9ad6f9, 0.218)
  })
}
export function clock(B, x, y, z, r) {
  disc(B, x, y, z, r, umber, mat.oak, 26)
  disc(B, x, y, z + 0.006, r * 0.913, gilt, M.brass, 26)
  disc(B, x, y, z + 0.011, r * 0.829, linen, M.lime, 26)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    B.box(
      x + sin(a) * r * 0.678,
      y + cos(a) * r * 0.678,
      z + 0.019,
      r * 0.061,
      r * 0.086,
      0.013,
      coal,
      M.iron,
    )
  }
  for (let a of [0.99, 5.371])
    B.beam(
      [x, y, z + 0.029],
      [x + sin(a) * r * 0.655, y + cos(a) * r * 0.655, z + 0.029],
      r * 0.069,
      ink,
      M.iron,
    )
}
export function cup(B, x, y, z, h = 0.12, c = cream) {
  B.tube(x, y, z, h * 0.383, h, c, M.ceramic, 10, h * 0.413)
  B.tube(x, y + h - 0.003, z, h * 0.372, 0.003, ink, M.ceramic, 11)
  pipe(
    B,
    [
      [x + h * 0.31, y + h * 0.81, z],
      [x + h * 0.62, y + h * 0.79, z],
      [x + h * 0.691, y + h * 0.493, z],
      [x + h * 0.603, y + h * 0.206, z],
      [x + h * 0.306, y + h * 0.218, z],
    ],
    h * 0.066,
    c,
    M.ceramic,
    6,
  )
}
export function fruit(B, x, y, z, c = gilt) {
  turned(
    B,
    x,
    y,
    z,
    [
      [0.087, 0],
      [0.139, 0.039],
      [0.207, 0.147],
      [0.196, 0.151],
      [0.073, 0.021],
    ],
    c,
    M.ceramic,
    15,
  )
  for (let i = 0; i < 8; i++) {
    let a = (i * tau) / 7,
      r = i === 7 ? 0.023 : 0.118
    jewel(
      B,
      x + r * sin(a),
      y + (i === 7 ? 0.215 : 0.142),
      z + r * cos(a),
      0.059,
      0.062,
      [0xc84620, 0xe4a327, 0xadb832, 0xad2824][i % 4],
      M.fruit,
      9,
      6,
    )
  }
}
