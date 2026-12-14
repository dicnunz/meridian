import { strict as assert } from 'node:assert'
import * as T from 'three'
import { bell } from '../src/bell/survey.js'
import { R, hash } from '../src/land.js'
import {
  layoutRows,
  drawList,
  placement,
  scopeOf,
  ordinate,
  possible,
  stride,
} from '../src/borough/placements.js'
import { localAddress } from '../src/borough/addresses.js'
import { cityNetwork } from '../src/borough/network.js'
import { yaw } from '../src/borough/axis.js'
let passed = 0
for (let e of cityNetwork().edges)
  for (let s = 0; s < e.span; s += 0.93)
    for (let sign of [-1, 1])
      for (let w of e.lanes) {
        const q = e.line.frame(e.begin + s)
        const a = localAddress(...e.line.at(e.begin + s, sign * w), yaw(q.v)).road
        if (a !== e && a?.name !== e.name) throw Error(e.index + ' ' + s + ' ' + e.name)
        passed++
      }
const family = [
  new T.BoxGeometry(6.071, 13.11, 2.836).translate(11.5, 6.5, 7.3),
  new T.SphereGeometry(4).translate(12, 9, 5),
]
const scope = scopeOf(family)
const input = Array.from({ length: 8417 }, (_, i) => {
  let r = (k) => hash(i, 866, k)
  return placement(
    -1150 + 1860 * r(1),
    -6 + 92 * r(2),
    -702 + 1403 * r(3),
    6 * r(4),
    i,
    r(5),
    r(6),
    r(7),
    r(8),
    0.42 + 1.3 * r(9),
    0.6 + r(10),
    0.56 + 2.48 * r(11),
  )
})
const layout = layoutRows(input, scope)
const view = drawList(family[0], layout)
const proj = new T.Matrix4(),
  planes = new T.Frustum(),
  camera = new T.PerspectiveCamera(66, 1.61, 0.083, 3700)
const sphere = new T.Sphere()
let count = 0,
  total = 0,
  visible = 0,
  max = 0,
  renders = 0
const bands = [0, 63, 185, 362, 1027, 2730]
const sorted = layout.places
const start = performance.now()
for (let i = 0; i < 96; i++) {
  let t = i * 0.617
  const eye = new T.Vector3(
    bell.x - 183 + Math.cos(t * 0.814) * 825,
    39 + Math.sin(t) * 21 + i * i * 0.022,
    bell.z + Math.sin(t * 0.752) * 732,
  )
  camera.rotation.set(0.28 * Math.sin(t * 1.22), -t * 0.572, 0, 'YXZ')
  camera.updateMatrixWorld()
  planes.setFromProjectionMatrix(proj.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
  const queue = Array.from({ length: bands.length - 1 }, () => [])
  for (let n = 0; n < layout.n; n++) {
    total++
    const x = layout.discs[n * 4] + bell.x - eye.x
    const y = layout.discs[n * 4 + 1]
    const z = layout.discs[n * 4 + 2] + bell.z - eye.z
    const r = layout.discs[n * 4 + 3]
    const d = Math.hypot(x, y - eye.y, z) - r
    const a = x / R
    sphere.center.set((R - y) * Math.sin(a), R - eye.y - (R - y) * Math.cos(a), z)
    sphere.radius = r * 1.013 + 0.001
    if (!planes.intersectsSphere(sphere) || d >= bands.at(-1)) continue
    visible++
    const j = bands.findIndex((x, k) => k > 0 && d < x) - 1
    queue[j].push(n)
  }
  for (let j = 0; j < queue.length; j++) {
    let expected = queue[j]
    let t = performance.now()
    let n = view.select(eye, planes, bands[j], bands[j + 1])
    max = Math.max(max, n)
    count += performance.now() - t
    renders++
    if (n) assert(possible(layout.total, eye, bands[j + 1], planes))
    assert.equal(n, expected.length)
    for (let k = 0; k < n; k++) {
      const idx = expected[k]
      assert.equal(view.ids[k], idx)
      for (let off = 0; off < stride; off++)
        if (view.data.array[k * stride + off] !== sorted[idx * stride + off])
          throw Error('Unexpected prop at ' + k)
    }
    const v = view.data.version
    assert.equal(view.select(eye, planes, bands[j], bands[j + 1]), n)
    assert.equal(view.data.version, v)
  }
}
console.log({
  passed,
  total,
  visible,
  max,
  renders,
  meanMs: count / renders,
  elapsed: performance.now() - start,
})
