// A small library of indexed, smoothly shaded forms. Every vertex belongs to
// a joint in the body rig, allowing shared meshes and independently posed actors.
import * as T from 'three'
import { manus, bindGrip } from './manus.js'
import { epaulettes } from './steward.js'
import { expedition } from './gear.js'
import { sew, outfit as wardrobeFit } from './wardrobe.js'
import { bindExpression } from './expression.js'
import { portrait } from './face.js'
import { bite } from './valley/people/speech.js'
import { dressFace } from './valley/people/field.js'
const tau = Math.PI * 2
const skinTones = [
  0xc58157, 0xe6ab7b, 0x764435, 0xde9063, 0xc68b6b, 0x945838, 0xe9bd9a, 0xb37658, 0xcf8760, 0xa26143,
]
const hairTones = [
  0x291c18, 0x553323, 0x261b19, 0x734125, 0x222022, 0x1c1918, 0x9a6d46, 0x333033, 0x774734, 0x262323,
]
const coats = [
  0x8a4736, 0x28535c, 0xb3986c, 0xd9caaa, 0x465052, 0x31506a, 0xd59746, 0x864d43, 0x747d68, 0x475e7d,
  0x608080, 0xab6a3f,
]
const pants = [0x263241, 0x534839, 0x455262, 0x2b313a, 0x374d57, 0x4a443e, 0x404858, 0x796956]
const satin = 0xeae7d9,
  leather = 0x533933,
  rubber = 0x252326,
  iron = 0x878982,
  navy = 0x242d39
export class Figure {
  constructor(level) {
    this.level = level
    this.n = [6, 10, 18][level]
    this.index = []
    this.pos = []
    this.tint = []
    this.nodes = []
    this.joint = 0
    this.matrix = new T.Matrix4()
    this.temp = new T.Vector3()
    this.angles = new T.Euler()
  }
  rest(x = 0, y = 0, z = 0, a = 0, b = 0, c = 0) {
    this.matrix.makeRotationFromEuler(this.angles.set(a, b, c, 'YXZ')).setPosition(x, y, z)
  }
  vertex(x, y, z, col, m, light = 1) {
    let p = this.temp.set(x, y, z).applyMatrix4(this.matrix)
    let i = this.pos.length / 3
    this.pos.push(p.x, p.y, p.z)
    this.tint.push(
      (((col >> 16) & 255) * light) / 255,
      (((col >> 8) & 255) * light) / 255,
      ((col & 255) * light) / 255,
      m,
    )
    this.nodes.push(this.joint)
    return i
  }
  // Rows are [height, radius across, radius front, forward, side, brightness].
  shell(rows, col, m = 0, n = this.n, warp) {
    const offset = this.pos.length / 3
    const up = rows[rows.length - 1][0] >= rows[0][0]
    for (let j = 0; j < rows.length; j++) {
      let [h, w, d = w, z = 0, x = 0, light = 1] = rows[j]
      for (let i = 0; i < n; i++) {
        const a = (tau * i) / n,
          co = Math.cos(a),
          si = Math.sin(a)
        let u = x + w * si,
          v = h,
          t = z + d * co
        if (warp) [u, v, t] = warp(u, v, t, a, j, co, si)
        const p = this.vertex(u, v, t, col, m, light)
        if (j) {
          const prev = p - n,
            next = offset + n * j + ((i + 1) % n)
          if (up) this.index.push(prev, next - n, p, p, next - n, next)
          else this.index.push(prev, p, next - n, p, next, next - n)
        }
      }
    }
  }
  ellipse(x, y, z, w, h, d, col, m = 0, n = this.n, steps = Math.round(n * 0.61)) {
    const rows = []
    for (let j = 0; j <= steps; j++) {
      const angle = Math.PI * (j / steps - 0.5),
        factor = Math.max(0.001, Math.cos(angle))
      rows.push([y + h * Math.sin(angle), w * factor, d * factor, z, x])
    }
    this.shell(rows, col, m, n)
  }
  beam(a, b, w, d, col, m = 0, n = 6) {
    const u = new T.Vector3(...a),
      v = new T.Vector3(...b)
    const direction = v.clone().sub(u).normalize()
    let normal = Math.abs(direction.y) > 0.93 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0)
    let binormal = direction.clone().cross(normal).normalize()
    normal = binormal.clone().cross(direction).normalize()
    const start = this.pos.length / 3
    const x = new T.Vector3()
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < n; i++) {
        const t = (tau * i) / n
        x.copy(j ? v : u)
          .addScaledVector(normal, Math.cos(t) * w)
          .addScaledVector(binormal, Math.sin(t) * d)
        this.vertex(x.x, x.y, x.z, col, m)
        const p = start + i,
          q = start + ((i + 1) % n)
        if (j) this.index.push(p, q, p + n, p + n, q, q + n)
      }
  }
  box(x, y, z, w, h, d, col, m = 0) {
    let start = this.pos.length / 3
    for (let k of [-0.5, 0.5])
      for (let j of [-0.5, 0.5])
        for (let i of [-0.5, 0.5]) this.vertex(x + w * i, y + h * j, z + d * k, col, m)
    for (let i of [
      0, 2, 1, 1, 2, 3, 4, 5, 6, 6, 5, 7, 0, 4, 2, 2, 4, 6, 1, 3, 5, 3, 7, 5, 2, 6, 3, 3, 6, 7, 0, 1, 4, 4,
      1, 5,
    ])
      this.index.push(start + i)
  }
  finish() {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.pos, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(this.tint, 4))
    g.setAttribute('joint', new T.Float32BufferAttribute(this.nodes, 1))
    g.setIndex(this.index)
    g.computeVertexNormals()
    bindExpression(g, this.motion)
    sew(g, this.garments)
    if (this.measurements) g.userData.shoulders = this.measurements
    bindGrip(g, this.pinch)
    return g
  }
}
function body(B, id, skin, cloth, leg, build, outfit) {
  const near = B.level === 2,
    mid = B.level > 0
  const trim = outfit?.trim ?? (id % 2 ? navy : 0xd5bc8d)
  const pack = !outfit && id % 3 === 0
  const sport = outfit?.sport
  const jacket = !sport && (!!outfit || id % 3 !== 1)
  B.joint = 1
  if (sport) {
    // Keep the short waistband under the hem as the shoulders
    // turn through a stroke and the hips stay over the feet.
    B.shell(
      [
        [-0.128, 0.021, 0.025, -0.007],
        [-0.104, 0.123, 0.073, -0.011],
        [-0.067, 0.168, 0.11, -0.009],
        [-0.028, 0.174, 0.119, -0.006],
        [0.017, 0.168, 0.112, 0],
        [0.041, 0.152, 0.101, 0.002],
        [0.042, 0.004, 0.003],
      ],
      leg,
      4,
    )
  } else B.ellipse(0, 0.02, -0.002, 0.165, 0.133, 0.123, leg, 3)
  B.joint = 0
  if (!near)
    B.shell(
      [
        [0.461, 0.064, 0.063, 0.001],
        [0.518, 0.055, 0.052, 0.007],
        [0.557, 0.046, 0.045, 0.011],
        [0.587, 0.039, 0.042, 0.021],
        [0.631, 0.033, 0.037, 0.025],
      ],
      skin,
      1,
    )
  const rows = [
    [-0.059, 0.177, 0.123, 0.004, 0, 0.82],
    [-0.026, 0.188, 0.131, 0.002],
    [0.059, 0.177, 0.126, 0.001],
    [0.112, 0.164, 0.12, 0],
    [0.173, 0.156, 0.115, 0.001],
    [0.219, 0.159, 0.126, 0],
    [0.342, 0.186, 0.131, 0.004],
    [0.394, 0.202, 0.133, 0.006],
    [0.443, 0.218, 0.111, 0.009],
    [0.492, 0.18, 0.092, 0.014],
    [0.518, 0.092, 0.081, 0.014],
    [0.519, 0.061, 0.067, 0.014],
  ]
  const belt = B.nodes.length
  if (sport) {
    rows[0] = [-0.022, 0.178, 0.126, 0, 0, 0.67]
    rows[1] = [-0.021, 0.193, 0.139, 0]
    rows[2] = [0.041, 0.188, 0.138, 0.002]
    rows[3] = [0.113, 0.173, 0.124, -0.001]
  }
  B.shell(
    mid ? rows : rows.filter((v, i) => [0, 4, 7, 9, 11].includes(i)),
    cloth,
    jacket || sport ? 4 : id % 2 ? 7 : 3,
    B.n,
    (x, y, z, a, j, c) => {
      let width = build ? 0.94 - 0.084 * Math.exp(-((y - 0.16) ** 2 / 0.012)) : 1
      let drape = near
        ? 0.0038 * Math.sin(a * 9 + 2.1 * Math.sin(y * 28)) + 0.0028 * Math.sin(y * 99 + x * 31)
        : 0
      return [x * width + drape, y, z + drape]
    },
  )
  if (sport) B.nodes.fill(1, belt, belt + (mid ? 3 : 1) * B.n)
  if (mid && outfit?.screen) outfit.screen(B, belt)
  if (mid) {
    B.shell(
      [
        [0.492, 0.172, 0.096, 0.014],
        [0.526, 0.102, 0.089, 0.014],
        [jacket ? 0.562 : 0.535, 0.079, 0.074, 0.012],
        [jacket ? 0.565 : 0.536, 0.049, 0.051, 0.004],
      ],
      jacket ? trim : cloth,
      4,
    )
    if (jacket && !outfit?.wheelhouse && !outfit?.quartet) {
      let way = [
        [0.0, -0.04, 0.135],
        [0.0, 0.13, 0.124],
        [0, 0.218, 0.13],
        [0.0, 0.39, 0.146],
        [0, 0.483, 0.113],
        [0, 0.538, 0.098],
      ]
      for (let i = 1; i < way.length; i++) B.beam(way[i - 1], way[i], 0.005, 0.004, navy, 4)
      for (let s of [-1, 1]) {
        B.beam([0.124 * s, 0.167, 0.093], [0.058 * s, 0.042, 0.128], 0.007, 0.005, trim, 4)
        B.beam([0.016 * s, 0.48, 0.119], [0.095 * s, 0.531, 0.068], 0.009, 0.008, trim, 4)
        if (near) {
          B.ellipse(0.096 * s, 0.346, 0.119, 0.018, 0.02, 0.007, trim, 4, 9, 4)
          B.ellipse(0.096 * s, 0.346, 0.126, 0.013, 0.012, 0.004, cloth, 4, 8, 4)
        }
      }
      B.box(0, 0.39, 0.151, 0.014, 0.037, 0.007, iron, 5)
    }
    if (pack) {
      B.ellipse(0, 0.247, -0.164, 0.154, 0.241, 0.111, 0x674b36, 4)
      B.shell(
        [
          [0.032, 0.116, 0.078, -0.194],
          [0.081, 0.151, 0.102, -0.19],
          [0.31, 0.137, 0.107, -0.181],
          [0.399, 0.11, 0.083, -0.167],
          [0.422, 0.059, 0.038, -0.163],
        ],
        0x744f30,
        4,
      )
      B.ellipse(0, 0.133, -0.274, 0.119, 0.102, 0.045, 0x906441, 4)
      B.beam([-0.089, 0.17, -0.315], [0.089, 0.17, -0.315], 0.006, 0.005, 0xcbad6d, 5)
      for (let s of [-1, 1]) {
        let pts = [
          [s * 0.135, 0.11, -0.182],
          [s * 0.161, 0.22, -0.014],
          [s * 0.134, 0.341, 0.117],
          [s * 0.154, 0.493, 0.048],
          [s * 0.137, 0.502, -0.04],
          [s * 0.125, 0.38, -0.163],
        ]
        for (let i = 1; i < pts.length; i++) B.beam(pts[i - 1], pts[i], 0.018, 0.013, 0x5b4033, 4)
      }
    }
  }
  for (let k = 0; k < 2; k++) {
    const side = k === 0 ? -1 : 1
    B.joint = 3 + k * 3
    // The top of the leg turns about the hip, the lower leg about the knee.
    if (sport) {
      B.shell(
        [
          [0.023, 0.077, 0.079],
          [-0.111, 0.092, 0.103],
          [-0.245, 0.091, 0.097],
          [-0.282, 0.097, 0.092],
          [-0.289, 0.093, 0.089],
        ],
        leg,
        4,
      )
      B.shell(
        [
          [-0.267, 0.096, 0.097],
          [-0.285, 0.098, 0.097],
        ],
        satin,
        4,
      )
      B.shell(
        [
          [-0.236, 0.079, 0.085],
          [-0.331, 0.065, 0.067],
          [-0.395, 0.053, 0.052],
          [-0.44, 0.061, 0.063],
          [-0.47, 0.046, 0.061],
          [-0.478, 0.012, 0.02],
        ],
        skin,
        1,
      )
      B.joint++
      B.shell(
        [
          [0.032, 0.051, 0.061],
          [0, 0.056, 0.061],
          [-0.065, 0.06, 0.068, -0.012],
          [-0.123, 0.062, 0.067, -0.013],
          [-0.217, 0.042, 0.051, -0.011],
          [-0.393, 0.034, 0.039],
        ],
        skin,
        1,
      )
      B.shell(
        [
          [-0.241, 0.048, 0.054, -0.01],
          [-0.333, 0.043, 0.047],
          [-0.429, 0.041, 0.055],
        ],
        satin,
        4,
      )
      for (const h of [-0.259, -0.276])
        B.shell(
          [
            [h, 0.049, 0.056, -0.009],
            [h - 0.008, 0.049, 0.056, -0.009],
          ],
          cloth,
          4,
        )
    } else {
      B.shell(
        mid
          ? [
              [0.036, 0.074, 0.079, 0],
              [-0.069, 0.09, 0.11, 0.001],
              [-0.148, 0.087, 0.095, 0.005],
              [-0.206, 0.082, 0.084, 0.007],
              [-0.348, 0.069, 0.073, 0],
              [-0.399, 0.068, 0.067, 0],
              [-0.431, 0.072, 0.076, 0],
              [-0.462, 0.066, 0.073, 0],
              [-0.477, 0.035, 0.049, 0.002],
            ]
          : [
              [0, 0.085, 0.103],
              [-0.44, 0.068, 0.069],
            ],
        leg,
        3,
      )
      if (near) {
        B.beam([side * 0.044, -0.061, 0.091], [side * 0.078, -0.171, 0.04], 0.003, 0.003, navy, 3)
        B.beam([side * 0.087, -0.107, 0], [side * 0.069, -0.433, 0.0], 0.003, 0.003, 0xb8aa87, 3)
      }
      B.joint++
      B.shell(
        mid
          ? [
              [0.034, 0.062, 0.067, 0],
              [-0.016, 0.069, 0.069, -0.001],
              [-0.088, 0.073, 0.083, -0.008],
              [-0.168, 0.066, 0.074, -0.006],
              [-0.306, 0.061, 0.065, 0],
              [-0.352, 0.065, 0.068, 0.0],
              [-0.367, 0.068, 0.064, 0.0],
              [-0.389, 0.061, 0.063, -0.002],
              [-0.404, 0.067, 0.071, 0],
              [-0.422, 0.063, 0.061, -0.002],
            ]
          : [
              [0.01, 0.061, 0.069],
              [-0.42, 0.058, 0.062],
            ],
        leg,
        3,
      )
    }
    B.joint++
    const shoe = outfit?.boot ?? (sport ? satin : id % 2 ? leather : navy)
    if (mid) {
      B.shell(
        [
          [-0.087, 0.061, 0.134, 0.067],
          [-0.083, 0.069, 0.144, 0.067],
          [-0.064, 0.069, 0.144, 0.067],
          [-0.057, 0.067, 0.14, 0.067],
        ],
        id % 3 ? satin : rubber,
        3,
      )
      B.shell(
        [
          [-0.064, 0.068, 0.139, 0.067],
          [-0.035, 0.068, 0.137, 0.066],
          [-0.019, 0.062, 0.115, 0.048],
          [0.007, 0.057, 0.089, 0.021],
          [0.038, 0.058, 0.066, -0.003],
          [0.061, 0.045, 0.051, -0.011],
        ],
        shoe,
        4,
      )
      if (near) {
        for (let t = 0; t < 4; t++) {
          let y = 0.018 - 0.012 * t,
            z = 0.072 + 0.017 * t
          B.beam([-0.027, y, z], [0.027, y - 0.006, z + 0.01], 0.0028, 0.0023, satin, 3)
        }
      }
    } else B.ellipse(0, -0.028, 0.064, 0.068, 0.061, 0.142, shoe, 0, 6, 4)
    B.joint = 9 + k * 3
    let sleeveEnd = jacket ? -0.308 : -0.192
    if (sport && near) B.ellipse(0, 0.034, -0.005, 0.045, 0.035, 0.061, cloth, 4, 13, 6)
    B.shell(
      mid
        ? [
            [0.061, 0.025, 0.042, -0.008],
            [0.052, 0.05, 0.065, -0.009],
            [0.031, 0.064, 0.086, -0.008],
            [-0.016, 0.073, 0.093, 0],
            [-0.102, 0.064, 0.084, -0.003],
            [sleeveEnd + 0.018, 0.068, 0.073, 0],
            [sleeveEnd, 0.067, 0.071, 0],
            [sleeveEnd - 0.01, 0.053, 0.056, 0],
          ]
        : [
            [0.026, 0.075, 0.089],
            [sleeveEnd, 0.068, 0.072],
          ],
      cloth,
      4,
    )
    if (!jacket)
      B.shell(
        [
          [-0.149, 0.05, 0.055, 0],
          [-0.243, 0.048, 0.049, 0],
          [-0.317, 0.044, 0.045, 0],
        ],
        skin,
        1,
      )

    B.joint++
    if (jacket) {
      B.shell(
        mid
          ? [
              [0.038, 0.047, 0.059],
              [0.001, 0.063, 0.077],
              [-0.071, 0.064, 0.07],
              [-0.158, 0.051, 0.063],
              [-0.207, 0.053, 0.057],
              [-0.226, 0.051, 0.057],
              [-0.263, 0.039, 0.049],
            ]
          : [
              [0.028, 0.065, 0.078],
              [-0.263, 0.043, 0.05],
            ],
        cloth,
        4,
      )
      if (mid && !outfit?.wheelhouse)
        B.shell(
          [
            [-0.227, 0.054, 0.06],
            [-0.264, 0.044, 0.05],
          ],
          trim,
          3,
        )
    } else {
      B.shell(
        [
          [0.016, 0.044, 0.047],
          [-0.064, 0.048, 0.053],
          [-0.208, 0.034, 0.038],
          [-0.266, 0.031, 0.035],
        ],
        skin,
        1,
      )
      if (near && side < 0) {
        B.shell(
          [
            [-0.208, 0.035, 0.042],
            [-0.24, 0.034, 0.041],
          ],
          leather,
          4,
        )
        B.ellipse(-0.036, -0.223, 0.008, 0.009, 0.02, 0.021, iron, 5, 9, 4)
      }
    }
    B.joint++
    if (outfit?.gloves) {
      outfit.gloves(B, side, skin)
      continue
    }
    if (sport && k === 0 && !outfit.fineHands) {
      B.ellipse(0, -0.049, 0.001, 0.041, 0.051, 0.036, skin, 1, 13, 7)
      for (let j = 0; j < 4; j++)
        B.ellipse(-0.023, -0.02 - j * 0.02, -0.004, 0.022, 0.012, 0.022, skin, 1, 9, 6)
      B.ellipse(-0.016, -0.031, 0.026, 0.021, 0.014, 0.02, skin, 1, 10, 5)
      continue
    }
    if (outfit?.rider) {
      B.ellipse(0, -0.035, 0, 0.04, 0.052, 0.039, navy, 4, 16, 9)
      B.ellipse(0, -0.059, 0, 0.046, 0.038, 0.041, 0x24313a, 4, 16, 8)
      B.ellipse(-side * 0.032, -0.051, 0.02, 0.017, 0.033, 0.018, navy, 4, 12, 6)
      B.ellipse(side * 0.035, -0.038, -0.013, 0.008, 0.017, 0.019, 0x967353, 4, 8, 4)
      continue
    }
    if ((outfit?.fineHands || !outfit) && near) {
      B.joint--
      // Turn the cuff back into the sleeve and close it around the wrist.
      B.shell(
        [
          [-0.264, 0.044, 0.05],
          [-0.265, 0.042, 0.047],
          [-0.264, 0.036, 0.041],
          [-0.253, 0.033, 0.036],
          [-0.249, 0.007, 0.007],
        ],
        outfit?.wheelhouse ? 0xe9d8b7 : trim,
        3,
        28,
      )
      B.shell(
        [
          [-0.222, 0.035, 0.038],
          [-0.253, 0.034, 0.037],
          [-0.267, 0.029, 0.033],
          [-0.277, 0.023, 0.025],
          [-0.283, 0.013, 0.015],
          [-0.285, 0.001, 0.001],
        ],
        skin,
        1.22,
        22,
      )
      B.joint++
      B.ellipse(0, 0.002, 0.002, 0.0256, 0.025, 0.0318, skin, 1.22, 24, 12)
      manus(B, side, skin, outfit?.wheelhouse)
      continue
    }
    B.ellipse(0, -0.041, 0.003, 0.031, 0.065, 0.043, skin, 1, B.n, mid ? 7 : 4)
    if (near) {
      for (let j = 0; j < 4; j++) {
        let z = -0.027 + 0.018 * j,
          h = 0.143 - Math.abs(j - 2) * 0.006
        B.ellipse(-0.007 * side, -(h + 0.073) / 2, z, 0.009, (h - 0.065) / 2, 0.009, skin, 1, 6, 4)
      }
      B.ellipse(-side * 0.016, -0.05, 0.047, 0.014, 0.031, 0.014, skin, 1, 8, 4)
    } else if (mid) B.ellipse(-0.007 * side, -0.103, 0.002, 0.023, 0.039, 0.034, skin, 1)
  }
}
export function citizen(id, level, apron = false, outfit = null) {
  let B = new Figure(level)
  if (outfit && !outfit.crew) B.n = outfit.sport || outfit.quartet ? [7, 14, 28][level] : 28
  const skin = skinTones[id % skinTones.length]
  const cloth = outfit?.jacket ?? coats[(id * 5 + 7) % coats.length]
  const shoes = outfit?.pants ?? pants[(id * 3) % pants.length]
  const hair = hairTones[id % hairTones.length]
  const build = id % 4 === 1 || id % 6 === 2 || id % 6 === 5
  if ((!outfit && !apron) || outfit?.pattern) wardrobeFit(B, id, build, skin, cloth, shoes, outfit?.pattern)
  else body(B, id, skin, cloth, shoes, build, outfit)
  if (apron) {
    B.joint = 0
    const fabric = 0x205354
    B.shell(
      [
        [-0.159, 0.192, 0.159],
        [-0.127, 0.195, 0.163],
        [0.151, 0.183, 0.153],
        [0.296, 0.201, 0.146],
        [0.374, 0.208, 0.133],
      ],
      fabric,
      4,
    )
    for (let s of [-1, 1]) {
      B.beam([0.119 * s, 0.349, 0.116], [0.106 * s, 0.498, 0.096], 0.029, 0.023, fabric, 4)
      B.beam([0.106 * s, 0.498, 0.096], [0.094 * s, 0.525, -0.059], 0.028, 0.023, fabric, 4)
      B.ellipse(0.117 * s, 0.337, 0.121, 0.009, 0.009, 0.008, 0xdba56e, 5, 6, 4)
    }
    B.box(0.063, 0.272, 0.146, 0.081, 0.039, 0.008, 0xf4e8ce, 5)
    B.box(0.065, 0.272, 0.152, 0.055, 0.008, 0.006, 0x373131, 5)
    B.box(0, 0.064, 0.143, 0.22, 0.111, 0.027, 0x2b6060, 4)
  }
  const split = {
    vertices: B.pos.length / 3,
    indices: B.index.length,
    skin: [(skin >> 16) & 255, (skin >> 8) & 255, skin & 255],
  }
  B.detailedEyes = level === 2
  portrait(
    B,
    id,
    skin,
    hair,
    outfit?.brim ?? outfit?.cap ?? (id % 5 === 3 ? cloth : null),
    build,
    !!outfit?.crew,
    !outfit && !apron && id % 5 === 3,
  )
  if (level === 2) bite(B, id)
  if (outfit?.fittings) outfit.fittings(B, id)
  else if (outfit?.crew) epaulettes(B, id)
  else if (outfit?.sport) {
    B.joint = 0
    B.shell(
      [
        [0.485, 0.161, 0.097, 0.02],
        [0.524, 0.094, 0.084, 0.014],
      ],
      satin,
      4,
    )
    for (let s of [-1, 1]) {
      B.beam([s * 0.156, 0.473, 0.079], [s * 0.105, 0.502, 0.073], 0.011, 0.011, satin, 4)
      B.beam([s * 0.103, 0.501, 0.077], [s * 0.052, 0.506, 0.087], 0.011, 0.011, satin, 4)
      B.joint = s < 0 ? 10 : 13
      B.shell(
        [
          [-0.17, 0.042, 0.049],
          [-0.206, 0.039, 0.049],
        ],
        satin,
        4,
      )
      B.joint = 0
    }
  } else if (outfit && !outfit.pattern) expedition(B, cloth, outfit.cap, outfit.rider, !!outfit.brim)
  if (outfit?.cleats) outfit.cleats(B)
  const geo = B.finish()
  dressFace(geo, split.vertices, id, level)
  if (!outfit && !apron) geo.userData.neck = split
  return geo
}
