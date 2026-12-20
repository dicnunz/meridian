import { pose, streets } from './lots.js'
import { stone, slate, iron, gilt, cream } from './joiner.js'
import { quay } from './book.js'
const { PI, sin, cos } = Math
function standard(f, high) {
  const h = high ? 5.976 : 4.426
  const body = high ? 0x2b403c : iron
  if (!f.mid) {
    f.box(0, h * 0.5, 0, 0.131, h, 0.118, iron)
    f.box(0, h, 0, 0.396, 0.571, 0.428, cream, 3)
    f.light(0, h, 0, 3.961)
    return
  }
  const n = f.detail ? 9 : 5
  f.turned(
    0,
    0,
    0,
    [
      [0, 0.24],
      [0.123, 0.23, body, 7],
      [0.14, 0.179, body, 7],
      [0.952, 0.121, body, 7],
      [1.007, 0.155, gilt, 1],
      [1.121, 0.153, body, 7],
      [1.346, 0.081, body, 7],
      [h - 0.384, 0.06, body, 7],
      [h - 0.329, 0.12, gilt, 1],
      [h - 0.301, 0, body, 7],
    ],
    n,
  )
  const lights = high ? [-1, 1] : [0]
  for (const k of lights) {
    const x = k * 0.816
    if (high) {
      f.beam([0, h - 0.451, 0], [x, h - 0.427, 0], 0.085, body, 7)
      f.beam([0, h - 1.14, 0], [x, h - 0.439, 0], 0.052, body, 7)
      if (f.detail) f.arc(0.48 * k, h - 0.713, -0.031, 0.164, 0.164, 0.041, 0.062, gilt, 1, 12, 0, PI * 2)
    }
    f.turned(
      x,
      h,
      0,
      [
        [-0.441, 0.093],
        [-0.293, 0.246, body, 7],
        [-0.264, 0.223, body, 7],
        [0.312, 0.298, cream, 3],
        [0.337, 0.372, gilt, 1],
        [0.404, 0.358, body, 7],
        [0.593, 0.093, body, 7],
        [0.69, 0.041, gilt, 1],
        [0.741, 0, iron],
      ],
      6,
    )
    f.light(x, h, 0, high ? 3.49 : 4.617, 0xffc274)
    if (f.detail) {
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3
        f.beam(
          [x + 0.208 * sin(a), h - 0.268, 0.208 * cos(a)],
          [x + 0.307 * sin(a), h + 0.346, 0.307 * cos(a)],
          0.037,
          body,
          7,
        )
      }
    }
  }
  if (f.detail)
    for (const h of [0.17, 0.852, 1.394])
      f.tube(0, h, 0, h > 1 ? 0.099 : h > 0.8 ? 0.15 : 0.178, 0.029, gilt, 1, n)
}
function seat(f) {
  f.box(0, 0.444, 0, 2.186, 0.113, 0.653, 0x87502b, 2)
  f.box(0, 0.787, -0.313, 2.208, 0.45, 0.082, 0x8c522d, 2)
  for (const k of [-1, 1]) {
    const x = k * 0.862
    f.beam([x, 0.024, 0.224], [x, 0.966, -0.387], 0.078, iron, 7)
    f.beam([x, 0.012, -0.318], [x, 0.618, 0.19], 0.076, iron, 7)
    f.box(x, 0.693, -0.05, 0.079, 0.082, 0.586, iron, 7)
    if (f.detail) {
      for (const y of [-0.36, 0.263]) f.box(x, 0.051, y, 0.214, 0.101, 0.217, iron)
      f.beam([x, 0.364, 0.253], [x, 0.664, 0.205], 0.058, gilt, 1)
      f.arc(x * 0.921, 0.61, -0.389, 0.102, 0.102, 0.017, 0.148, gilt, 1, 9)
    }
  }
  if (f.detail) {
    for (let j = 0; j < 4; j++) {
      f.box(0, 0.681 + j * 0.097, -0.269, 2.169, 0.024, 0.016, 0x4a2719)
      f.box(0, 0.502, -0.211 + 0.14 * j, 2.113, 0.018, 0.012, 0x311f17)
    }
    f.box(0, 0.808, -0.253, 0.473, 0.126, 0.014, gilt, 1)
  }
}
function cleat(f) {
  if (!f.mid) {
    f.box(0, 0.274, 0, 0.274, 0.542, 0.271, iron, 7)
    f.box(0, 0.533, 0, 0.566, 0.156, 0.273, iron, 7)
    return
  }
  f.turned(
    0,
    0.034,
    0,
    [
      [0, 0.262],
      [0.128, 0.241, iron, 1],
      [0.162, 0.146, iron, 1],
      [0.431, 0.139, 0xffffff, -1],
      [0.538, 0.269, iron, 1],
      [0.633, 0.241, iron, 7],
      [0.662, 0, iron, 1],
    ],
    f.detail ? 14 : 7,
  )
  f.box(0, 0.464, 0, 0.677, 0.102, 0.146, iron, 1)
  if (f.detail) {
    for (let j = 0; j < 4; j++)
      f.turned(
        0,
        0.218 + j * 0.044,
        0,
        [
          [0, 0.163],
          [0.036, 0.177, stone, 2],
          [0.042, 0.142, stone, 2],
        ],
        13,
      )
    for (const x of [-1, 1])
      for (const z of [-1, 1]) f.box(x * 0.139, 0.176, z * 0.139, 0.046, 0.052, 0.047, slate, 1)
  }
}
function grate(f) {
  f.patch(0, 0.012, 0, 1.737, 1.735, 0x42392b)
  if (f.mid) {
    for (let j = 0; j < 9; j++) f.patch((j - 4) * 0.181, 0.017, 0, 0.083, 1.611, slate, 1)
    for (let j = 0; j < 9; j++) f.patch(0, 0.023, (j - 4) * 0.182, 1.614, 0.062, slate, 1)
    for (let i of [-1, 1]) {
      f.box(0.886 * i, 0.037, 0, 0.128, 0.066, 1.876, stone, 17)
      f.box(0, 0.037, 0.874 * i, 1.61, 0.066, 0.122, stone, 17)
    }
  }
}
export function lamplight(add) {
  const { lamps, mooring, furniture, trees } = streets()
  for (let k of [0, 1])
    add(
      'lamps' + k,
      (f) => standard(f, k),
      lamps.filter((o) => o.kind === k),
      [21, 86, 456],
      [5, 35, 262],
    )
  add('seat', seat, furniture, [18, 118], [0, 57])
  add('bollard', cleat, mooring, [23, 54, 142], [0, 27, 80])
  add(
    'grate',
    grate,
    trees
      .filter(
        (o) =>
          !streets().gardens.lawns.some(
            (p) => Math.abs(o.x - p.x) < p.sx * 10 && Math.abs(o.z - p.z) < p.sz * 10,
          ),
      )
      .map((o) => pose(o.x, quay, o.z)),
    [45, 132],
    [17, 61],
    { noCast: true },
  )
}
