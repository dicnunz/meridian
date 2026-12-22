import { shelter } from './valley/fauna/shelter.js'
import { poll, brush } from './valley/fauna/tufts.js'
import { hide, weight } from './valley/fauna/oxhide.js'
// The animal is modelled in a standing pose in metres, facing local +Z.
// A second bone weight eases each bend into the adjoining muscle group.
import * as T from 'three'
import { Figure } from './figure.js'
import { smooth } from './land.js'
const white = 0xfff9e4,
  hoof = 0x453931
const signs = [-1, 1]
import { muzzle } from './valley/fauna/muzzle.js'
import { orbit } from './valley/fauna/cowEye.js'
import { pinna } from './valley/fauna/lobes.js'
import { limbs } from './range.js'
function anatomy(b, level) {
  let mid = level > 0
  function ellipse(x, y, z, w, h, d, c, m = 0, segments = mid ? 9 : 6) {
    b.ellipse(x, y, z, w, h, d, c, m, segments)
  }
  b.motionField = hide(b, level)
  poll(b)
  b.joint = 2
  muzzle(b)
  for (const side of signs) {
    orbit(b, side)
    pinna(b, side)
  }
  // Bony and flexible portions of the tail followed by the brush.
  b.joint = 5
  b.shell(
    [
      [0.73, 0.019, 0.019, -1.12],
      [0.98, 0.023, 0.027, -1.085],
      [1.217, 0.023, 0.039, -1.032],
      [1.406, 0.043, 0.057, -0.95],
      [1.46, 0.045, 0.061, -0.87],
    ],
    white,
    1,
    mid ? 9 : 5,
  )
  b.joint = 6
  b.shell(
    [
      [0.197, 0.003, 0.003, -1.148],
      [0.306, 0.036, 0.051, -1.164],
      [0.399, 0.03, 0.035, -1.128],
      [0.533, 0.019, 0.022, -1.123],
      [0.747, 0.021, 0.021, -1.12],
    ],
    0x3c2b21,
    8,
    mid ? 10 : 5,
  )
  brush(b)
  for (let k = 0; k < 4; k++) {
    b.joint = 15 + k
    const heel = limbs(k)[2]
    const h = heel[0],
      z = heel[2]
    if (mid) {
      for (let t of signs) {
        // Coronet, bevel and sole. A straight cleft splits the
        // two walls of horn. The toes flare outward at the ground.
        let rings = [
          [0.0, 0.001, 0.001, 0.027, 0.029],
          [0.0, 0.027, 0.075, 0.026, 0.032],
          [0.002, 0.032, 0.087, 0.028, 0.033],
          [0.0075, 0.0335, 0.093, 0.034, 0.035],
          [0.016, 0.034, 0.093, 0.035, 0.035],
          [0.038, 0.033, 0.085, 0.031, 0.034],
          [0.067, 0.032, 0.076, 0.021, 0.033],
          [0.082, 0.031, 0.068, 0.012, 0.031],
          [0.091, 0.029, 0.065, 0.008, 0.03],
          [0.096, 0.027, 0.059, 0.006, 0.029],
          [0.099, 0.022, 0.05, 0.003, 0.026],
          [0.1, 0.001, 0.001, 0, 0.022],
        ]
        if (level === 1) rings = rings.filter((_, i) => [0, 2, 4, 7, 10, 11].includes(i))
        b.shell(
          rings.map(([y, w, d, off, s]) => [y, w, d, z + off, h + t * s]),
          hoof,
          9,
          level > 1 ? 19 : 8,
          (x, y, w, a, row, c, s) => {
            const arch = smooth(0.03, 0.095, y)
            const lip = 0.004 * arch * c - 0.0018 * Math.sin(5.1 * a) * arch
            const rake = c * c * c * 0.0044 * (1 - arch) * t
            const flat = s * t < 0 ? 1 + c * 0.236 : 0.96
            return [h + t * Math.max(0.0017, (x - h + rake) * t * flat), y + lip, w]
          },
        )
        ellipse(h + t * 0.024, 0.126, z - 0.087, 0.014, 0.022, 0.01, hoof, 9, 6)
      }
    } else ellipse(h, 0.049, z + 0.028, 0.068, 0.054, 0.119, hoof, 9, 6)
  }
}
export function bovine(level) {
  const b = new Figure(level)
  const marks = []
  b.mark = (p, x, y, z, w) => {
    marks.push([p, x, y, z, w])
  }
  anatomy(b, level)
  const g = b.finish()
  const aux = new Float32Array(4 * b.nodes.length)
  for (let [i, x, y, z, w] of marks) aux.set([x, y, z, w], 4 * i)
  g.setAttribute('detail', new T.BufferAttribute(aux, 4))
  const weights = [],
    third = []
  for (let k = 0; k < b.nodes.length; k++) {
    const id = b.nodes[k],
      z = b.pos[k * 3 + 2],
      y = b.pos[k * 3 + 1]
    if (b.tint[k * 4 + 3] === 11) {
      const [base, u, b1, r, b2] = weight(b.pos[k * 3], y, z, b.motionField[k] / 255)
      g.attributes.joint.setX(k, base)
      weights.push(u, b1)
      third.push(r, b2)
      continue
    }
    third.push(0, 0)
    if (id >= 15) weights.push(0, 0)
    else if (id === 5) weights.push(0, smooth(1.295, 1.437, y))
    else if (id === 6) weights.push(5, smooth(0.61, 0.761, y))
    else weights.push(0, 0)
  }
  g.setAttribute('secondary', new T.Float32BufferAttribute(weights, 2))
  g.setAttribute('third', new T.Float32BufferAttribute(third, 2))
  return shelter(g, 0, level)
}
