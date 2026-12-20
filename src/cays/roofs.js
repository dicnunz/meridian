import {
  chalk,
  stone,
  sand,
  pale,
  tile,
  slate,
  cedar,
  oiled,
  iron,
  blue,
  gilt,
  glass,
  leaf,
  cream,
  teal,
  amber,
  moss,
  sea,
  red,
} from './joiner.js'
const { PI, sin, cos, min, max, hypot } = Math
function chimney(f, x, y, z, tall, brick) {
  f.box(x, y + tall * 0.5, z, 0.884, tall, 0.893, brick, 17)
  f.box(x, y + tall + 0.052, z, 1.155, 0.204, 1.161, stone, 17)
  if (f.detail) {
    f.box(x, y + tall - 0.381, z, 0.976, 0.158, 1.016, brick, 17)
    for (const k of [-1, 1]) {
      f.turned(
        x + k * 0.241,
        y + tall + 0.135,
        z,
        [
          [0, 0.185],
          [0.438, 0.146, tile, 4],
          [0.463, 0.19, tile, 4],
          [0.513, 0.19, red, 4],
          [0.513, 0, iron],
        ],
        f.near ? 10 : 6,
      )
    }
  }
}
function gable(f, m) {
  const { w, d, eaves: h, form: k, rise } = m,
    a = w * 0.5,
    b = d * 0.5
  const r = rise * (k === 1 ? 0.927 : k === 7 ? 0.914 : 1)
  const rear = [0, h + r, -b],
    front = [0, h + r, b]
  const ridge = k === 6 ? 7 : -5
  for (const s of [-1, 1]) {
    const x = s * a
    f.quad([x, h, b], [x, h, -b], rear, front, k === 6 ? slate : 0xffffff, ridge, d, hypot(r, a))
    const p = f.pivot(0, h, b * s, s > 0 ? 0 : PI)
    f.quad([-a, 0, 0], [a, 0, 0], [0, r, 0], [0, r, 0], 0xffffff, -4, w, r)
    if (f.mid) {
      if (k === 1 || k === 7) {
        const n = k === 7 ? 4 : 6
        const offset = k === 7 ? 0.394 : 0.064
        for (let i = 0; i < n; i++) {
          const v = i / n
          const width = w * (1 - v)
          const top = r * (v + 1 / n) + offset
          f.sill(0, top - r / n - 0.369, 0.036, width - 0.013, r / n + 0.379, 0.103, 0xffffff, -4)
          if (i === n - 1 || k === 1) {
            f.box(0, top + 0.038, 0.071, width + 0.227, 0.151, 0.31, pale, 17)
          } else
            for (const side of [-1, 1]) {
              const span = a / n + 0.313
              f.sill(
                side * (a * (1 - v) - span * 0.5 + 0.092),
                top - 0.073,
                0.099,
                span,
                0.143,
                0.317,
                pale,
                17,
              )
            }
        }
        if (k === 7) {
          f.arc(0, r + 0.317, 0.03, w / 8, 0.792, 0.241, 0.162, pale, 17, 14)
          f.wall(0, r + 0.163, 0.102, w * 0.242, 0.519, 0xffffff, -4)
          f.box(0, r + 0.102, 0.214, w * 0.29, 0.144, 0.298, pale, 17)
          if (f.detail)
            f.turned(
              0,
              r + 1.24,
              0.052,
              [
                [0, 0.159],
                [0.252, 0.101, iron, 7],
                [0.295, 0.276, gilt, 1],
                [0.537, 0.273, gilt, 1],
                [0.684, 0.12, gilt, 1],
                [0.784, 0, gilt, 1],
              ],
              9,
            )
        }
      } else {
        for (const t of [-1, 1]) {
          f.beam(
            [a * t, 0.09, 0.039],
            [0, r + 0.089, 0.039],
            0.226,
            k === 6 ? iron : pale,
            k === 6 ? 7 : 17,
          )
          if (f.detail)
            f.beam([a * t, -0.225, 0.057], [0, r - 0.216, 0.057], 0.103, k === 6 ? tile : stone, 17)
        }
      }
      if (k === 0 || k === 6) {
        f.wall(0, 0.05, 0.065, 1.692, 2.216, 0x865742, 2)
        if (f.detail) {
          f.wall(0, 0.15, 0.092, 1.491, 1.995, 0xffffff, -7)
          f.sill(0, -0.063, 0.234, 1.85, 0.161, 0.652, stone, 17)
          for (const t of [-1, 1])
            f.beam([t * 0.7, 0.23, 0.122], [-t * 0.7, 2.02, 0.122], 0.07, 0x553321, 2)
          f.box(0, 1.103, 0.136, 0.074, 2.034, 0.061, iron, 7)
        }
        if (s === 1) {
          f.box(0, r - 0.973, 0.721, 0.224, 0.271, 1.931, oiled, 2)
          f.box(0, r - 0.974, 1.494, 0.239, 0.318, 0.117, iron, 1)
          if (f.detail) {
            f.beam([0, r - 1.946, 0.185], [0, r - 1.061, 1.291], 0.159, oiled, 2)
            f.box(0, r - 1.381, 1.496, 0.06, 0.537, 0.086, gilt, 1)
            f.cable([0.0, r - 1.714, 1.49], [0.0, -0.842, 1.49], 0.11, 0.028, oiled, 2, 3)
            f.arc(0, -0.823, 1.45, 0.108, 0.176, 0.046, 0.057, iron, 1, 9, PI * 0.334, PI * 2.253)
          }
        }
      } else {
        f.wall(0, 0.237, 0.157, 1.68, 2.452, 0xffffff, -21, 1, 1)
        f.sill(0, 0.437, 0.288, 1.211, 0.167, 0.326, pale, 17)
        if (f.detail) {
          f.box(0, 3.345, 0.282, 0.349, 0.482, 0.339, pale, 17)
          for (const t of [-1, 1]) f.sill(1.233 * t, 1.299, 0.229, 0.285, 0.253, 0.237, stone, 17)
        }
      }
    }
    f.origin(...p)
  }
  if (f.mid) {
    f.box(0, h + r + 0.022, 0, 0.342, 0.219, d + 0.12, k === 6 ? iron : tile, k === 6 ? 7 : 4)
    chimney(f, -a * 0.596, h + 0.55, -b * 0.443, r * 0.551 + 0.65, k === 6 ? 0x955032 : 0xb27855)
    if (f.detail) {
      for (const t of [-1, 1]) {
        const x = t * a * 0.546
        const y = h + r * 0.454
        for (const s of [-1, 1]) {
          const z = s * 2.297 + (t > 0 ? -0.581 : 0.46)
          if (t < 0 && s < 0) continue
          const old = f.pivot(x, y, z, PI * 0.5 * t)
          f.box(0, 0.126, 0.021, 1.983, 1.373, 1.311, slate, 7)
          f.wall(0, -0.258, 0.692, 1.911, 1.184, 0xffffff, -26, 2, 1)
          f.box(0, 0.857, 0.114, 2.206, 0.185, 1.513, 0x515b57, 7)
          f.origin(...old)
        }
      }
    }
  }
}
function hipped(f, m) {
  const { w, d, eaves: h, rise, form: k } = m,
    a = w * 0.5,
    b = d * 0.5
  const height = k === 5 ? rise * 0.611 : rise
  const ax = k === 5 ? a - 0.91 : a * 0.384,
    az = k === 5 ? b - 0.91 : b * 0.379
  const c = k === 5 ? slate : 0xffffff,
    roof = k === 5 ? 7 : -5
  for (const s of [-1, 1]) {
    f.quad(
      [-a, h, b * s],
      [a, h, b * s],
      [ax, h + height, az * s],
      [-ax, h + height, az * s],
      c,
      roof,
      w,
      hypot(height, b - az),
    )
    f.quad(
      [a * s, h, -b],
      [a * s, h, b],
      [ax * s, h + height, az],
      [ax * s, h + height, -az],
      c,
      roof,
      d,
      hypot(height, a - ax),
    )
  }
  f.patch(0, h + height, 0, 2 * ax, 2 * az, 0x684f41, k === 5 ? 17 : 7)
  if (f.mid) {
    const top = h + height
    chimney(f, -a * 0.468, top - 1.61, -b * 0.384, 2.949, k === 5 ? stone : 0xbd8257)
    if (k === 5) {
      f.box(-0.58, top + 0.912, 0.514, 4.551, 1.813, 3.711, 0xbaa483, 17)
      f.box(-0.58, top + 1.938, 0.514, 4.873, 0.231, 3.961, slate, 7)
      if (f.detail) {
        for (let n = 0; n < 3; n++) {
          const z = -3.5 + 2.68 * n
          f.box(3.021, top + 0.784, z, 2.093, 1.221, 2.244, 0x7c8179, 1)
          f.tube(3.021, top + 1.381, z, 0.721, 0.16, 0x434744, 7, 12)
          for (let l = -6; l <= 6; l++) f.box(3.021 + 0.091 * l, top + 1.549, z, 0.027, 0.034, 1.193, iron)
        }
      }
    } else if (f.detail) {
      for (const x of k === 2 ? [-3.51, 0.0, 3.51] : [-2.173, 2.173]) {
        const z = b - 0.86,
          y = h + 0.836
        f.box(x, y, z, 1.721, 1.387, 1.84, 0x876044, 2)
        f.wall(x, y - 0.546, z + 0.929, 1.489, 1.117, 0xffffff, -26, 2, 1)
        f.sill(x, y - 0.721, z + 0.986, 1.812, 0.148, 0.216, stone, 17)
        for (const side of [-1, 1]) {
          f.quad(
            [x + side * 0.997, y + 0.665, z + 1.07],
            [x, y + 1.292, z + 1.07],
            [x, y + 1.292, z - 1.738],
            [x + side * 0.997, y + 0.665, z - 1.738],
            c,
            roof,
            1.128,
            2.791,
          )
          f.beam([x + side, y + 0.692, z + 1.074], [x, y + 1.292, z + 1.074], 0.105, pale, 17)
        }
        f.quad(
          [x - 0.96, y + 0.656, z + 0.906],
          [x + 0.96, y + 0.656, z + 0.906],
          [x, y + 1.28, z + 0.9],
          [x, y + 1.28, z + 0.9],
          cedar,
          2,
        )
      }
    }
  }
}
function aerial(f, m) {
  const { w, d, eaves: h, rise: r } = m
  if (!f.detail) return
  const x = w * 0.149,
    z = -d * 0.273,
    y = h + r + 0.43
  f.tube(x, h + r * 0.241, z, 0.066, r * 0.759 + 3.391, 0x777670, 1, 7, 0.033)
  for (const k of [-1, 1])
    f.beam([x, y + 2.16, z], [x + k * 1.361, h + r * 0.386, z + 2.692], 0.017, 0x252522, 1)
  f.beam([x - 1.21, y + 2.632, z], [x + 1.17, y + 2.632, z], 0.053, iron, 1)
  for (let j = 0; j < 8; j++) {
    const u = x - 1.04 + j * 0.306
    f.box(u, y + 2.648, z, 0.019, 0.034, 0.981 - 0.051 * j, slate, 1)
  }
  if (f.near) {
    const l = 0.369
    f.beam([x, y + 0.362, z], [x + 0.42, y + 0.69, z + 0.26], 0.054, iron, 1)
    for (let j = 0; j < 12; j++) {
      const q = (a) => [
        x + 0.41 + l * cos((a * PI) / 6),
        y + 0.751 + l * sin((a * PI) / 6),
        z + 0.413 - 0.22 * l * sin((a * PI) / 6),
      ]
      const c = [x + 0.41, y + 0.751, z + 0.265]
      f.quad(q(j), q(j + 1), c, c, pale, 7)
    }
  }
}
export function roofs(f, m) {
  if (m.form === 0 || m.form === 1 || m.form === 6 || m.form === 7 || m.form === 10) gable(f, m)
  else hipped(f, m)
  if (m.form !== 1 && m.form !== 3 && m.form !== 6) aerial(f, m)
}
