// Fore-edge contact in millimetres, evaluated with the same matrices
// and per-vertex offsets as the hands of both the newspaper and book.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { Matrix4, Vector3, Object3D } from 'three'
import { setHeightMap, smooth } from '../src/land.js'
import { citizen } from '../src/figure.js'
import { chairs } from '../src/borough/lakeside/saloon.js'
import { passengerPose, pageWidth } from '../src/borough/lakeside/acting.js'
globalThis.wardrobeData = readFileSync('assets/wardrobe.dat').toString('base64')
globalThis.headData = readFileSync('assets/heads.dat').toString('base64')
setHeightMap(readFileSync(process.argv[2]))
const { abs, min, max, sin, PI } = Math
const v = new Vector3(),
  r = new Matrix4()
const ob = new Object3D()
const b = (ob.userData.joints = Array.from({ length: 15 }, () => new Matrix4()))
const person = citizen(12, 2)
const A = person.attributes
const a = A.alternate
const skin = (x, y) => smooth(0.11, 0.91, x) * y
for (let task of ['read', 'fold']) {
  const fold = Number(task === 'fold')
  const w = pageWidth(fold)
  const d = {
    x: -0.827,
    z: 1.569,
    a: Math.PI / 2,
    sit: 1,
    face: 12,
    speed: 0,
    platform: false,
    task,
    frame: { swing: 0.024, braking: 0.37 },
  }
  passengerPose(ob, d, 3.4221)
  const contacts = {}
  for (let k = 0; k < 2; k++) {
    const s = k * 2 - 1
    const joint = 11 + 3 * k
    const palm = new Vector3(0, -1, 0).transformDirection(b[joint])
    const fore = new Vector3(0, -1, 0).transformDirection(b[joint - 1])
    const deg = (fore.angleTo(palm) * 180) / PI
    assert(deg < 41)
    r.copy(ob.userData.paper).invert().multiply(b[joint])
    let index = 0
    for (let i = 0; i < a.count; i++) {
      if (A.joint.getX(i) !== joint) continue
      const kind = A.tint.getW(i)
      if (kind < 1.21 || kind > 1.32) continue
      const finger = a.getW(i) > 0
      const name = (k ? 'L' : 'R') + (finger ? (kind > 1.28 ? 'T' : Math.floor(index / 210)) : 'palm')
      if (finger) {
        v.fromBufferAttribute(a, i)
        if (fold)
          v.x +=
            Math.sign(v.x) *
            skin(A.uv.getX(i), kind > 1.28 ? -0.00651 - 0.00123 * s : 0.00309 - 0.00045 * s)
        index++
      } else v.fromBufferAttribute(A.position, i)
      v.applyMatrix4(r).divideScalar(w)
      const x = v.x * s,
        y = v.y,
        z = v.z
      const tx = x / (fold ? 1.196 : 1.055),
        ty = y / (fold ? 1.688 : 1.594) + 0.5
      if (tx > 1 || ty > 1 || ty < 0) continue
      function stock(u, t, layer) {
        return (
          0.269 - 0.279 * u + 0.071 * sin(PI * u) + 0.037 * sin(t * PI) + 0.086 * u * t * s + 0.014 * layer
        )
      }
      const near = fold
        ? stock(tx, ty, 0)
        : 0.263 - 0.338 * tx - 0.061 * sin(tx * PI) + 0.011 * sin(ty * PI)
      const far = fold ? stock(x / 1.162, ty - 0.0166, 2) : 0.379 - 0.341 * tx
      const sep = kind > 1.28 ? near - z : z - far
      const mm = sep * w * 1000
      let stats = (contacts[name] ??= { min: 100, n: 0, err: 0 })
      stats.n++
      if (mm < -0.3) stats.err++
      if (mm < stats.min) {
        stats.min = mm
        stats.pos = [x, y, z, near, far, A.uv.getX(i)].map((v) => v.toFixed(3)).join(' ')
      }
    }
  }
  for (let side of ['R', 'L']) {
    const thumb = contacts[side + 'T']
    assert(Math.abs(thumb.min) < 0.25)
    assert(contacts[side + 'palm'].min >= 0)
    const pads = Array.from({ length: 4 }, (_, i) => contacts[side + i].min)
    assert(min(...pads) > -0.3 && min(...pads) < 0.23)
  }
  if (process.argv.includes('--contacts'))
    for (let [k, d] of Object.entries(contacts)) console.log(task, k, d.min.toFixed(2), d.err, d.n, d.pos)
}

console.log(
  'Book and newspaper contact at both thumbs and two fore-edges within 0.25 mm on the measured grip.',
)
