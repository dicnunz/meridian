import { readFileSync } from 'node:fs'
import { Vector3, Matrix4, Euler } from 'three'
import { contacts } from './shell.js'
import { outfit } from '../../../src/wardrobe.js'
import { Figure } from '../../../src/figure.js'
import { stride } from '../../../src/borough/footways/gait.js'
import { seatedFold } from '../../../src/valley/people/lap.js'
import assert from 'node:assert/strict'
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
const A = new Vector3(),
  B = new Vector3(),
  bones = Array.from({ length: 15 }, () => new Matrix4())
const sample = +process.argv[2] || 8
function crease(p, hip) {
  const S = (lo, hi, v) => {
    let t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)
  }
  let x = Math.abs(p.x),
    y = p.y - hip,
    z = p.z
  let front = S(-0.021, 0.074, z)
  let side = S(0.129, 0.194, x)
  let centre = S(0.0, 0.091, x)
  let cap = 0.105 + 0.012 * centre - 0.064 * side
  let d = cap - y
  let k = 0.5 * (d + Math.sqrt(d * d + 0.00043)) * front
  p.y += 0.854 * k
  p.z += 0.309 * k
  p.x += 0.0072 * Math.sign(p.x) * S(0.107, 0.173, x) * (1 - S(0.045, 0.16, y))
  p.z -= 0.003 * (1 - S(-0.083, -0.02, z)) * (1 - S(-0.003, 0.117, y))
}
let tot = 0,
  standing = 0,
  seated = 0,
  combinations = 0
// Inspect both body sizes, the jacket lining and the trousers. Do not
// count fly vs fly or lapel vs lapel as piercing the other garment.
for (let lv of process.argv[3] ? [+process.argv[3]] : [0, 1, 2])
  for (let style of [0, 1, 2, 3, 4, 6, 7])
    for (let build of [0, 1]) {
      const person = new Figure(lv)
      outfit(person, build, !!build, 0x554433, 0x991133, 0x332299, { style })
      const g = person.finish()
      const { joint: J, alternate: E, tint: T, position: P } = g.attributes
      const start = person.garments[1].begin
      const geo = { index: { array: g.index.array.subarray(0, person.garments[0].part.idx.length) } }
      const pose = new Float32Array(start * 3)
      const above = new Int8Array(start)
      for (let i = 0; i < start; i++) {
        const k = J.getX(i)
        if (![0, 1, 3, 6].includes(k)) continue
        const y = P.getY(i)
        if (y > -0.183 && y < 0.242) above[i] = T.getW(i) < 15.2 ? 1 : -1
      }
      const contactsAt = []
      let low = 9,
        high = -1,
        ex
      for (let j = 0; j < sample + 3; j++) {
        stride(bones, build, ((j - 1) / sample) * 1.09, j === 0 ? 0 : 1.38)
        const sit = j > sample
        if (sit) {
          const wave = j === sample + 1 ? 1 : -1
          bones[1].makeTranslation(0, 0.564, 0)
          bones[0]
            .makeRotationFromEuler(new Euler(0.118 + 0.036 * wave, 0.074 * wave, 0.01 * wave, 'YXZ'))
            .setPosition(0.013 * wave, 0.564, 0.012)
          for (let side of [-1, 1])
            bones[side < 0 ? 3 : 6]
              .makeRotationFromEuler(new Euler(j === sample + 1 ? -1.335 : -1.478, side * 0.056, 0, 'YXZ'))
              .setPosition(side * 0.097, 0.564, 0)
        }
        assert.equal(seatedFold(bones), +sit)
        ++combinations
        for (let i = 0; i < start; i++) {
          const w = E.getW(i),
            b = Math.floor(w)
          A.fromBufferAttribute(P, i).applyMatrix4(bones[J.getX(i)])
          B.fromBufferAttribute(E, i).applyMatrix4(bones[b])
          A.lerp(B, w - b)
          if (sit && above[i] === 1) crease(A, 0.564)
          A.toArray(pose, 3 * i)
        }
        const stats = contacts(geo, pose, (i, k, l) => above[i] || above[k] || above[l])
        if (sit) seated += stats.collisions
        else standing += stats.collisions
        contactsAt.push(stats.collisions)
        if (stats.collisions) {
          for (let k of stats.example) {
            let y = P.getY(k)
            if (y < low) low = y
            if (y > high) high = y
          }
          if (sit)
            ex = stats.example.map((k) =>
              [k, J.getX(k), pose[k * 3], pose[k * 3 + 1] - 0.564, pose[k * 3 + 2]]
                .map((x, j) => (j < 2 ? x : Math.round(x * 1000)))
                .join(','),
            )
        }
      }
      let sum = contactsAt.reduce((a, b) => a + b)
      tot += sum
      if (sum > 0 && process.env.VERBOSE) {
        console.log(
          lv + '-' + style + (build ? 'b' : 'a'),
          Math.round(low * 1000),
          Math.round(high * 1000),
          contactsAt.join(' '),
        )
        if (ex && process.env.VERBOSE) console.log(ex.join('/'))
      }
    }
console.log({ combinations, crossings: tot, standing, seated })
// Some compression inside the folded tails is intentional. Guard
// against the original 14,139 walking and 9,597 seated interpenetrations.
if (!process.argv[3]) {
  assert(standing < (sample + 1) * 12)
  assert(seated < 750)
}
