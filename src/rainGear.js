import * as T from 'three'
import { hash } from './land.js'
import { ribs } from './valley/parasol.js'
import { Batch } from './batch.js'
import { poseJoint } from './hiking.js'

const tau = 2 * Math.PI
const palm = new T.Vector3(),
  elbow = new T.Vector3(),
  shoulder = new T.Vector3()
const line = 0x393c41,
  aluminium = 0x8c9296,
  tip = 0xd0bd98
const shades = [
  [0xa23127, 0x932624, 0xefa156],
  [0x176257, 0x15675f, 0xa6cb96],
  [0xe69626, 0xe89b29, 0xf1cd7a],
  [0x99283b, 0xf6e2c2, 0xfaefe3],
  [0x213541, 0x243b51, 0x657f90],
  [0x315a91, 0x2a5391, 0xd9ddd3],
  [0x393035, 0x45363c, 0x956557],
  [0x62694c, 0x6b7951, 0xc9aa55],
]
export function canopyChoice(id) {
  return Math.floor(hash(id, 871, 912) * shades.length)
}
export function umbrellaHand(m, id, t, lift=1, push=0) {
  // The right hand is free to greet someone. Solve from the left
  // shoulder to the grip after gait and torso animation have run.
  shoulder.set(0.192, 0.427, 0.011).applyMatrix4(m[0])
  const motion = Math.sin(t * 4.21 + id)
  const low=1-lift
  const arm=-.124+.044*motion+low*.146*Math.sin(t*3.26+id*.21)-.114*push
  poseJoint(m, 12, shoulder.x, shoulder.y, shoulder.z, arm, 0.054, .24+.092*lift+.151*push)
  elbow.set(0, -0.303, 0).applyMatrix4(m[12])
  poseJoint(m, 13, elbow.x, elbow.y, elbow.z, -.365-2.034*lift+.043*motion, -.128*lift, .106+.004*lift)
  palm.set(0, -0.259, 0).applyMatrix4(m[13])
  poseJoint(m, 14, palm.x, palm.y, palm.z, -.391-1.564*lift, -.273, .15)
  m.grasp=-.94
  return palm.set(-.031, -.088, -.004).applyMatrix4(m[14])
}
export function rainTilt(out, id, t, yaw, lift=1, fan=1, push=0) {
  const pitch = -0.189 + 0.038 * Math.sin(t * 1.733 + id) + 0.018 * Math.cos(t * 3.05)
  const roll = 0.153 + 0.027 * Math.cos(t * 1.795 + id)
  const carry=2.327+.097*Math.sin(t*3.27+id)
  const tip=(1-lift)*carry+lift*pitch+.403*(1-fan)*lift+.113*push
  return out.set(tip, yaw, roll*fan-.117*(1-fan)-.071*push, 'YXZ')
}
export function umbrella(index, detail = 1) {
  const B = new Batch()
  const [fabric, pair, trim] = shades[index]
  const panels = 10,
    span = detail > 1 ? 7 : detail ? 4 : 2,
    bands = detail > 1 ? 6 : detail ? 4 : 2
  const point = (q, r, lift = 0) => {
    const shape = Math.sin(Math.PI * (q - Math.floor(q)))
    const a = (q * tau) / panels
    const rr = r * (0.583 - 0.034 * r * r * shape)
    return [
      rr * Math.sin(a),
      1.037 - 0.067 * r - 0.181 * r * r - 0.037 * shape * r * r + lift,
      rr * Math.cos(a),
    ]
  }
  // Cut each panel along its radial seams, then lower the unsupported
  // centre of the hem. Bind the rim with a second strip of fabric.
  for (let j = 0; j < panels; j++) {
    for (let k = 0; k < span; k++) {
      const a = j + k / span,
        b = j + (k + 1) / span
      for (let l = 0; l < bands; l++) {
        const r = 0.018 + (0.973 * l) / bands,
          s = 0.018 + (0.973 * (l + 1)) / bands
        B.quad(
          point(a, r),
          point(b, r),
          point(b, s),
          point(a, s),
          j % 2 ? fabric : pair,
          1,
          1,
          1,
          0.984 + 0.035 * Math.cos((Math.PI * 2 * (k + 0.5)) / span),
        )
      }
      B.quad(point(a, 0.991), point(b, 0.991), point(b, 1), point(a, 1), trim, 1)
      if (detail === 2 && index % 3 === 1) {
        B.quad(
          point(a, 0.922, 0.002),
          point(b, 0.922, 0.002),
          point(b, 0.932, 0.002),
          point(a, 0.932, 0.002),
          trim,
          1,
        )
      }
    }
    if (detail) {
      const start = [0, 0.667, 0]
      for (let r = 0; r < bands; r++)
        B.beam(point(j, r / bands, -0.005), point(j, (r + 1) / bands, -0.005), 0.0061, line)
      B.beam(start, point(j, 0.521, -0.006), 0.0052, aluminium)
      B.beam(point(j, 0.984, -0.005), point(j, 1.016, -0.005), 0.0094, tip)
    }
  }
  const frame=B.p.length
  B.tube(0, 0.025, 0, 0.008, 1.003, aluminium, 0, detail ? 9 : 5)
  const runner=B.p.length
  B.tube(0, 0.648, 0, 0.019, 0.047, line, 0, detail ? 10 : 5)
  const end=B.p.length
  B.tube(0, 1.022, 0, 0.024, 0.031, line, 0, detail ? 10 : 5, 0.009)
  B.tube(0, 1.045, 0, 0.006, 0.035, aluminium, 0, detail ? 9 : 5)
  B.tube(0, -0.124, 0, 0.019, 0.196, 0x69442f, 0, detail ? 12 : 6)
  B.tube(0, 0.051, 0, 0.021, 0.021, tip, 0, detail ? 12 : 6)
  const loop = (u) => [0.04 - 0.04 * Math.cos(u), -0.111 - 0.057 * Math.sin(u), 0.011 * Math.sin(u)]
  if (detail)
    for (let j = 0; j < 10; j++)
      B.beam(loop((j * Math.PI) / 10), loop(((j + 1) * Math.PI) / 10), 0.026, 0x764d37)
  const g=B.build()
  g.setAttribute('hinge',new T.BufferAttribute(ribs(B.p,frame,runner,end),3))
  return g
}
