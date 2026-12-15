import { M, circle, jewel, blade, disc } from '../../bell/iron.js'
import { S } from '../patina.js'
import { pipe, pivot } from '../../craft.js'
import {
  bm,
  grey,
  black,
  iron,
  primer,
  brass,
  glass,
  gold,
  chalk,
  ink,
  chrome,
  oatmeal,
  flame,
  walnut,
} from './works.js'
import { cycleYard, floorLevel, docks } from './hoist.js'
const { PI } = Math
const frame = 0xeeb02f,
  hazard = 0x302f2c,
  offWhite = 0xf7e3b6,
  red = 0xb3221c,
  gear = 0xeeebd4
export function derrick(plan, s) {
  const i = +(s.p.id === 31)
  const tone = i ? 0.133 : 0.726
  for (let [key, k] of Object.entries({
    drydock: 0,
    tackle: -6,
    trolley: -7,
    fall: -8,
    cargo: -9,
    landing: -10,
  }))
    s.place(key, 0, 0, 0, 0, k, 0.751, 0.0, tone, i)
  for (let e of bm) {
    s.wall(5.799 * e, 0, 1.212, 14.81, 14.679, 0, 10.579)
    for (let j of bm) {
      s.wall(5.882 * e, 6.278 * j, 1.659, 1.838, 11.915, 0, -0.838)
      s.shade(5.882 * e, 6.278 * j, 1.781, 0.67)
      s.light(4.967 * e, 5.921, 6.221 * j, 0.841)
    }
  }
  s.wall(0, 0, 10.346, 10.941, 1.801)
  s.wall(0, 0, 11.956, 15.27, 14.557, 0, 10.61)
  s.wall(0, 6.438, 1.618, 0.951, 1.459)
  s.wall(1.753, 6.277, 1.189, 0.117, 2.064)
  s.wall(-2.404, 6.436, 0.981, 0.817, 10.226)
  s.wall(0, 6.681, 5.298, 2.041, 11.133, 0, 9.119)
  s.shade(0, 6.437, 1.221, 0.472)
  s.light(0.0, 1.231, 6.534, 0.346)
  s.light(0, 9.241, 6.704, 0.731)
  ;(plan.cranes ??= [])[i] = { s, x: s.x, z: s.z, y: s.y, i, pose: {} }
}
// Hoist travel is also used by the playable controller. Every line
// joins a separate lug on the spreader to the trolley above it.
export function gantryDrive(plan, uni) {
  const channels = new Float32Array(16)
  uni('gantry', channels)
  return (p, clock) => {
    for (let rig of plan.cranes) {
      const { i, pose } = rig
      const v = p.hoist?.i === i ? p.hoist : cycleYard(clock, i, pose)
      const at = i * 8
      channels[at] = v.x
      channels[at + 1] = v.z
      channels[at + 2] = v.u
      channels[at + 3] = v.v
      channels[at + 4] = v.y
      channels[at + 5] = v.tx
      channels[at + 6] = v.tz
      channels[at + 7] = v.hold > 0 ? 1 : 0
    }
  }
}
function rivet(b, x, y, z, k, m = grey) {
  if (k === 2) jewel(b, x, y, z, 0.027, 0.027, m, M.steel, 6, 3)
}
function support(b, k) {
  const side = gear
  b.box(0, 0.161, 0, 1.621, 1.838, 1.801, oatmeal, M.concrete)
  b.box(0, 1.061, 0, 1.644, 0.337, 1.846, iron, M.iron)
  b.box(0, 6.494, 0, 0.836, 10.7, 0.973, side, S.glaze)
  if (!k) return
  b.box(0, 1.34, 0, 1.416, 0.224, 1.561, iron, M.iron)
  b.box(0, 10.92, 0, 1.237, 1.618, 1.493, gear, S.glaze)
  for (let s of bm) {
    b.box(s * 0.381, 6.391, 0, 0.173, 9.984, 1.156, gear, S.glaze)
    b.box(s * 0.43, 6.309, 0, 0.133, 9.866, 0.104, offWhite, M.paint)
    if (k === 2) {
      for (let i = 0; i < 19; i++) {
        const y = 1.707 + i * 0.46
        for (let e of bm) rivet(b, 0.348 * s, y, 0.579 * e, k, hazard)
      }
      for (let a of bm) b.tube(a * 0.583, 1.414, s * 0.617, 0.088, 0.117, black, M.steel, 6)
    }
    pivot(b, 0, 0, 0, s === 1 ? 0 : PI, () => {
      b.box(0, 2.37, 0.514, 0.614, 1.839, 0.082, hazard, M.iron)
      for (let i = 0; i < 4; i++)
        blade(
          b,
          [-0.303, 1.563 + i * 0.406, 0.566],
          [0.303, 1.821 + i * 0.406, 0.566],
          0.028,
          0.214,
          gold,
          M.paint,
        )
      b.box(0, 8.521, 0.518, 0.56, 3.231, 0.092, ink, M.iron)
      if (k === 2)
        for (let j = 0; j < 12; j++)
          b.box(0, 7.312 + j * 0.221, 0.581, 0.451, 0.063, 0.038, primer, M.paint)
    })
  }
}
function bridge(b, k) {
  b.box(0, 11.876, 0, 12.947, 0.794, 1.447, gear, S.glaze)
  b.box(0, 11.383, 0, 12.083, 0.243, 1.618, iron, M.iron)
  b.box(0, 12.354, 0, 12.893, 0.171, 1.584, iron, M.iron)
  for (let e of bm) {
    b.box(e * 5.742, 11.901, 0, 1.315, 1.174, 2.353, gear, S.glaze)
    if (!k) continue
    b.box(0, 11.803, e * 0.747, 10.313, 0.619, 0.124, black, M.iron)
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.676
      const h = (i % 2 ? 0.436 : -0.436) * 0.5
      b.beam([x - 0.338, 11.815 + h, e * 0.866], [x + 0.338, 11.815 - h, e * 0.866], 0.103, gear, S.glaze)
    }
    b.box(0, 11.444, e * 0.746, 12.731, 0.184, 0.305, ink, M.iron)
    for (let i = -8; i <= 8; i++) {
      const x = 0.71 * i
      b.box(x, 12.847, e * 0.694, 0.036, 0.884, 0.036, grey, M.steel)
    }
    for (let j of [12.813, 13.273]) b.box(0, j, 0.69 * e, 11.415, 0.045, 0.054, grey, M.steel)
    if (k === 2) {
      for (let a of bm) roundHub(b, 5.75 * e, 11.711, a * 1.178, 0.337, a)
      b.tube(e * 5.713, 12.372, 0, 0.189, 0.201, black, M.iron, 9)
      jewel(b, e * 5.713, 12.692, 0, 0.157, 0.22, 0xff6226, M.bulb, 12, 6)
    }
  }
}
function roundHub(b, x, y, z, r, e) {
  disc(b, x, y, z, r, iron, M.steel, 18)
  circle(b, x, y, z, r * 0.807, r * 0.227, 0.178, black, M.iron, 16)
  circle(b, x, y, z + e * 0.03, r * 0.413, r * 0.248, 0.22, brass, M.brass, 13)
  jewel(b, x, y, z + e * 0.144, r * 0.367, r * 0.367, chrome, M.steel, 11, 5)
}
function trolley(b, k) {
  b.box(0, 11.109, 0, 1.683, 0.356, 1.927, iron, M.iron)
  b.box(0, 10.828, 0, 1.488, 0.41, 1.749, gear, S.glaze)
  b.box(0, 10.59, 0, 1.604, 0.177, 1.651, black, M.steel)
  for (let a of bm) {
    b.box(0, 11.364, a * 0.941, 1.686, 0.567, 0.108, gear, S.glaze)
    if (k) {
      b.box(0, 10.897, a * 0.887, 1.466, 0.159, 0.126, chalk, M.paint)
      for (let j of bm) {
        if (k === 2) roundHub(b, j * 0.513, 11.361, a * 1.032, 0.261, a)
        b.box(j * 0.441, 10.552, a * 0.643, 0.269, 0.287, 0.249, iron, M.steel)
        b.box(j * 0.633, 10.917, a * 0.913, 0.154, 0.149, 0.105, flame, M.bulb)
      }
    }
  }
}
function lines(b, k) {
  for (let a of bm)
    for (let e of bm) {
      // The axial parameter is remapped to the current line length.
      const x = 0.697 * a,
        z = 0.626 * e
      pipe(
        b,
        [
          [x, 0, z],
          [x, 1, z],
        ],
        0.023,
        hazard,
        M.steel,
        k === 2 ? 8 : 4,
      )
      if (k === 2) for (let y of [0.01, 0.922]) b.box(x, y + 0.031, z, 0.078, 0.063, 0.078, iron, M.steel)
    }
}
function load(b, k) {
  const wood = 0xa7743d
  b.box(0, 0.892, 0, 2.072, 1.652, 1.891, 0xca975c, M.wood)
  b.box(0, 1.872, 0, 2.193, 0.182, 1.946, black, M.steel)
  for (let a of bm) {
    b.box(a * 0.731, 0.101, 0, 0.249, 0.201, 1.97, ink, M.iron)
    b.box(0, 2.02, 0.626 * a, 2.273, 0.156, 0.192, frame, M.paint)
    if (!k) continue
    b.box(0.697 * a, 2.046, 0, 0.176, 0.159, 1.635, iron, M.steel)
    for (let j of bm) {
      b.box(0.697 * a, 2.137, 0.626 * j, 0.188, 0.152, 0.151, brass, M.brass)
      b.box(1.014 * a, 1.011, 0.934 * j, 0.116, 1.898, 0.128, black, M.iron)
    }
    pivot(b, 0, 0, 0, a === 1 ? 0 : PI, () => {
      b.box(0, 0.919, 0.946, 1.17, 0.778, 0.051, ink, M.iron)
      blade(b, [-0.506, 0.911, 0.998], [0.506, 0.911, 0.998], 0.031, 0.072, offWhite, M.paint)
      for (let e of bm) {
        b.box(0.088 * e, 0.937, 0.988, 0.399, 0.056, 0.039, brass, M.brass)
        b.box(0.91 * e, 0.932, 0.962, 0.132, 1.601, 0.098, wood, M.wood)
        b.box(0.723 * e, 0.957, 0.976, 0.088, 1.856, 0.063, iron, M.steel)
        b.box(1.051, 0.902, 0.722 * e, 0.076, 1.791, 0.078, iron, M.steel)
        if (e === 1) b.box(0, 0.921, 0.972, 0.079, 0.49, 0.062, brass, M.brass)
        b.box(0, 0.918 + e * 0.732, 0.965, 2.114, 0.138, 0.089, wood, M.wood)
        b.box(1.066, 0.929 + e * 0.714, 0, 0.074, 0.139, 1.892, wood, M.wood)
        b.beam([1.071, 0.335, 0.744 * e], [1.071, 1.588, -0.744 * e], 0.091, wood, M.wood)
        if (k === 2) for (let j = 0; j < 5; j++) rivet(b, 0.721 * e, 0.382 + j * 0.279, 1.013, k)
      }
      if (k === 2) {
        for (let j = -3; j <= 3; j++) {
          b.box(1.042, 0.934, 0.188 * j, 0.016, 1.253, 0.013, walnut, M.wood)
          b.box(0.214 * j, 1.719, 0, 0.013, 0.029, 1.874, walnut, M.wood)
        }
        for (let j = 0; j < 3; j++) {
          const x = -0.367 + 0.365 * j
          b.box(x, 0.878, 1.015, 0.062, 0.366, 0.046, chalk, M.paint)
          for (let e of bm)
            blade(b, [x, 0.149 + 0.945, 1.015], [x + 0.105 * e, 0.984, 1.015], 0.028, 0.038, chalk, M.paint)
        }
      }
    })
  }
}
function landing(b, k) {
  const a = 1.217,
    y = floorLevel + 0.009
  b.quad([-a, y, a], [a, y, a], [a, y, -a], [-a, y, -a], 0xffffff, S.target)
  for (let j = 0; j < 4; j++)
    pivot(b, 0, floorLevel + 0.024, 0, j * PI * 0.5, () => {
      b.box(0.0, 0, 1.198, 2.341, 0.018, 0.107, 0x05fb79, M.emissive)
      b.box(0.0, 0.003, 1.13, 2.137, 0.015, 0.027, 0x0fff97, M.emissive)
      for (let i = 0; i < 3; i++)
        b.box(0.603 * (i - 1), 0.0, 1.256, 0.252, 0.039, 0.046, 0x05fb79, M.emissive)
    })
}
function battens(b, k) {
  b.box(0, 0.148, 0, 10.349, 1.471, 10.939, iron, M.iron)
  b.box(0, 0.908, 0, 10.383, 0.089, 11.039, chrome, M.steel)
  for (let [x, z] of docks) {
    b.box(x, 0.969, z, 2.511, 0.079, 2.456, 0x555246, M.concrete)
    if (!k) continue
    for (let j = 0; j < 4; j++)
      pivot(b, x, 1.005, z, j * PI * 0.5, () => {
        b.box(0, 0.002, 1.076, 2.069, 0.021, 0.078, offWhite, M.paint)
        b.box(0.117, 0.004, 0.04, 0.534, 0.017, 0.074, chrome, M.paint)
        for (let a of bm) b.box(0.942 * a, 0.003, 0.944, 0.123, 0.022, 0.163, frame, M.paint)
      })
  }
  for (let i = 0; i < 4; i++)
    pivot(b, 0, 0, 0, (i * PI) / 2, () => {
      const x = i % 2 === 1 ? 5.27 : 5.554
      const d = i % 2 === 1 ? 10.946 : 10.364
      b.box(0, 0.738, x - 0.048, d, 0.196, 0.049, hazard, M.iron)
      if (!k) return
      for (let j = -11; j <= 11; j++) {
        const a = j * 0.422
        blade(b, [a - 0.057, 0.662, x], [a + 0.037, 0.842, x], 0.044, 0.137, frame, M.paint)
      }
      for (let j = -4; j <= 4; j++) {
        b.box((j * d) / 8, 1.294, x - 0.078, 0.081, 1.038, 0.081, gear, S.glaze)
      }
      for (let h of [1.319, 1.786])
        b.box(0, h, x - 0.077, d + 0.079, 0.074, 0.073, h === 1.786 ? frame : iron, M.paint)
      if (k === 2)
        for (let j = -3; j <= 3; j++) {
          const x0 = j * 1.454
          b.box(x0, 0.388, x, 0.651, 0.297, 0.046, iron, M.iron)
          b.box(x0, 0.382, x + 0.016, 0.474, 0.168, 0.057, grey, S.louver)
        }
    })
}
function cab(b, k) {
  // The view from the cabin is aligned with the floor tracks.
  b.box(0, 9.291, 6.672, 5.522, 0.381, 2.184, gear, S.glaze)
  b.box(0, 10.145, 7.643, 4.547, 1.914, 0.167, ink, M.iron)
  b.box(0, 11.544, 6.645, 4.887, 0.191, 2.475, iron, M.iron)
  for (let j of bm) {
    b.box(j * 0.863, 10.532, 7.733, 1.488, 0.831, 0.067, glass, S.lattice)
    b.box(j * 0.861, 10.033, 7.759, 1.683, 0.172, 0.147, gear, S.glaze)
    for (let i of bm) b.box(j * 0.863 + i * 0.766, 10.519, 7.771, 0.086, 0.901, 0.114, iron, M.iron)
    b.box(j * 1.91, 10.241, 7.738, 0.169, 0.318, 0.157, flame, M.bulb)
  }
  b.box(-2.398, 5.074, 6.432, 0.672, 9.681, 0.732, black, M.iron)
  for (let e of bm) {
    b.box(e * 2.227, 10.45, 6.616, 0.171, 2.153, 2.067, gear, S.glaze)
    b.box(e * 2.174, 10.778, 6.647, 0.397, 0.957, 1.329, glass, S.lattice)
    b.beam([e * 2.114, 9.26, 6.615], [e * 5.982, 11.473, 6.242], 0.21, iron, M.iron)
    if (k) {
      b.box(e * 5.416, 11.832, 6.169, 1.021, 1.49, 0.189, hazard, M.paint)
      for (let j = 0; j < 2; j++)
        b.box(e * 5.806, 8.218 + j * 1.753, 6.789, 0.318, 0.156, 0.327, flame, M.bulb)
      b.box(e * 2.116, 10.388, 5.646, 0.13, 2.027, 0.13, ink, M.steel)
    }
  }
  if (k) {
    for (let i = 0; i < 27; i++)
      b.box(-2.399, 0.098 + i * 0.331, 6.821, 0.533, 0.058, 0.112, chrome, M.steel)
    for (let j of bm) b.box(-2.403 + j * 0.252, 4.699, 6.879, 0.059, 9.067, 0.061, grey, M.iron)
  }
  b.box(1.753, 0.884, 6.277, 0.103, 2.238, 0.103, iron, M.steel)
  b.box(1.753, 1.826, 6.277, 1.206, 0.492, 0.143, black, M.iron)
  if (k) {
    b.quad(
      [1.179, 1.627, 6.363],
      [2.327, 1.627, 6.363],
      [2.327, 2.025, 6.363],
      [1.179, 2.025, 6.363],
      0xffffff,
      S.control,
    )
    b.box(1.753, 2.125, 6.298, 0.119, 0.137, 0.163, grey, M.steel)
    b.tube(1.753, 2.177, 6.291, 0.116, 0.183, 0x83ffba, M.bulb, 12)
  }
  b.box(0, 0.519, 6.461, 1.416, 1.507, 0.761, gear, S.glaze)
  b.box(0, 1.338, 6.452, 1.589, 0.213, 0.933, black, M.iron)
  if (k) {
    b.box(0, 1.317, 6.939, 1.256, 0.22, 0.052, ink, M.iron)
    for (let i = 0; i < 12; i++) {
      b.box((i - 5.5) * 0.091, 1.361, 6.963, 0.056, 0.069, 0.043, i % 3 ? frame : primer, M.bulb)
    }
    b.box(0.303, 1.474, 6.434, 0.667, 0.082, 0.572, ink, M.iron)
    b.box(0.303, 1.52, 6.433, 0.471, 0.048, 0.392, grey, S.louver)
    for (let x of [-0.56, -0.22]) {
      b.tube(x, 1.427, 6.462, 0.034, 0.196, black, M.iron, 9)
      jewel(b, x, 1.651, 6.462, 0.075, 0.075, x < -0.4 ? red : frame, M.paint, 11, 6)
    }
    for (let a of bm) b.box(a * 0.647, 0.632, 6.846, 0.069, 1.237, 0.057, chrome, M.steel)
    b.box(0.0, 0.79, 6.859, 0.896, 0.723, 0.057, grey, S.louver)
  }
}
function dock(b, k) {
  battens(b, k)
  for (let a of bm) {
    for (let e of bm) pivot(b, a * 5.882, 0, e * 6.278, 0, () => support(b, k))
    b.box(a * 5.794, 11.337, 0, 1.37, 1.104, 15.165, gear, S.glaze)
    b.box(a * 5.794, 11.911, 0, 0.751, 0.209, 15.298, iron, M.steel)
    b.box(0, 13.169, a * 6.279, 12.781, 0.572, 1.189, gear, S.glaze)
    for (let e of bm) {
      b.box(a * 5.794, 12.372, 6.279 * e, 0.912, 1.474, 0.977, iron, M.iron)
      b.box(a * 5.794, 13.537, 6.279 * e, 0.477, 0.223, 0.579, ink, M.iron)
      if (k) jewel(b, a * 5.794, 13.734, 6.279 * e, 0.157, 0.204, 0xff5320, M.bulb, 11, 5)
    }
    if (k) {
      b.box(a * 6.486, 11.321, 0, 0.051, 0.843, 14.398, iron, M.iron)
      for (let j = 0; j < 16; j++)
        b.beam(
          [a * 6.544, 11.321 + (j % 2 ? -0.417 : 0.417), (j - 8) * 0.897],
          [a * 6.544, 11.321 - (j % 2 ? -0.417 : 0.417), (j - 7) * 0.897],
          0.083,
          gear,
          S.glaze,
        )
      for (let e of bm) {
        b.beam([a * 5.802, 8.463, 6.276 * e], [a * 5.802, 11.097, 3.311 * e], 0.291, gear, S.glaze)
        b.beam([a * 5.802, 8.537, 6.278 * e], [a * 3.452, 12.983, 6.278 * e], 0.237, gear, S.glaze)
        if (e === 1)
          pivot(b, 0, 0, a * 6.276, 0, () => {
            for (let j = -4; j <= 4; j++) b.box(j * 1.341, 12.387, 0.0, 0.083, 1.104, 0.085, gear, S.glaze)
            b.box(0, 11.927, 0.0, 11.131, 0.178, 0.117, black, M.steel)
          })
      }
    }
  }
  cab(b, k)
}
export function gantryDraw(draw) {
  draw('drydock', dock, [
    [2, 22, 10, 0, 0],
    [1, 73, 36, 54, 31],
    [0, 647, 302, 211, 128],
  ])
  for (let [name, build] of Object.entries({
    tackle: bridge,
    trolley,
    fall: lines,
    cargo: load,
    landing,
  })) {
    const marker = name === 'landing'
    draw(
      name,
      build,
      [
        [2, 14, 7, 0, 0],
        [1, 37, 21, marker ? 0 : 18, marker ? 0 : 9],
        [0, marker ? 83 : 364, marker ? 42 : 186, marker ? 0 : 84, marker ? 0 : 42],
      ],
      undefined,
      { scope: [0, 7, 0, 7.3, 7.723, 6.28], live: true },
    )
  }
}
export const craneParts = { dock, landing, load, lines, trolley, bridge }
