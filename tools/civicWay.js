import { readFileSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import * as T from 'three'
import { roadworks } from '../src/borough/works.js'
import { drawCells } from '../src/borough/matrix.js'
import { tiles, districts, registerGround } from '../src/borough/feet.js'
import { grade, ridge } from '../src/borough/grade.js'
import { cityNetwork } from '../src/borough/network.js'
import { circuit, atRail, platforms } from '../src/borough/line.js'
import { boardLevel, railDatum } from '../src/borough/embedded.js'
import { bell } from '../src/bell/survey.js'
import { loadCargo, unloadCargo } from '../src/cargo.js'
import { setHeightMap, ground, floor, R } from '../src/land.js'
setHeightMap(readFileSync(process.argv[2]))
const city = cityNetwork()
const { shipment, transfer, bytes } = loadCargo(
  roadworks(ridge()).filter(([, , t]) => t.surface === 'street'),
)
assert(bytes < 16 * 1048576)
const parts = unloadCargo(structuredClone(shipment, { transfer }))
const camera = new T.PerspectiveCamera(61, 1.67, 0.05, 5700)
const fr = new T.Frustum(),
  matrix = new T.Matrix4()
let total = 0,
  visible = 0,
  tests = 0,
  all = 0,
  above = 0
const layers = []
let street, track
for (let [g, , t] of parts) {
  assert(g.index.count > 0)
  total += g.index.count / 3
  for (let a of Object.values(g.attributes))
    for (let v of a.array) if (!isFinite(v)) throw Error(t.kind + ' contains a non-finite value')
  let k = g.userData.plat,
    count = g.index.count
  assert(k[0] !== undefined && k.at(-1) === count && k[4] === 0)
  for (let i = 0; i < k.length; i += 6) {
    assert(k[i + 4] < k[i + 5])
    if (i > 0) assert.equal(k[i + 4], k[i - 1])
    for (let n = k[i + 4]; n < k[i + 5]; n++) {
      const p = g.index.array[n] * 3,
        x = g.attributes.position.array
      const d = Math.hypot(x[p] - k[i], x[p + 1] - k[i + 1], x[p + 2] - k[i + 2])
      if (d > k[i + 3] + 0.001) throw Error('Escaped cell ' + n)
    }
  }
  if (g.userData.steps) {
    const fn = tiles(g, g.userData.steps)
    registerGround(fn)
    if (t.kind === 'slab') street = fn
    if (t.kind === 'rails') track = fn
  }
  layers.push([drawCells(g), t, g])
}
for (let [cells, t, g] of layers) {
  for (let j = 0; j < 24; j++) {
    let a = (j / 12) * Math.PI
    let eye = new T.Vector3(bell.x, 46, bell.z + 64)
    camera.rotation.set(-0.108, a, 0, 'YXZ')
    camera.updateMatrixWorld()
    fr.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse))
    const n = cells.select(eye, fr, t.reach)
    assert(n <= g.index.count && n === g.drawRange.count)
    const before = g.index.version
    cells.select(eye, fr, t.reach)
    assert.equal(before, g.index.version)
    let offset = 0
    for (let k = 0; k < cells.mask.length; k++)
      if (cells.mask[k]) {
        const p = g.userData.plat[k * 6 + 4],
          q = g.userData.plat[k * 6 + 5]
        for (let i = p; i < q; i++)
          if (cells.source[i] !== g.index.array[offset++]) throw Error('Wrong cell index')
      }
    assert.equal(offset, n)
    visible += n / 3
  }
}
visible /= 24
assert(visible > 1000 && visible < total * 0.52)
for (let e of city.edges) {
  for (let i = 0; i < e.line.length; i += 0.33)
    for (let k of [...e.lanes, -e.w - 0.3, e.w + 0.33, e.w + e.walk - 0.29]) {
      const [x, z] = e.line.at(i, k)
      const y = street(x, z)
      const h = grade(x, z)
      if (Math.abs(h - ground(x + bell.x, z + bell.z)) > 0.000002) throw Error('Profile mismatch')
      tests++
      if (i > e.begin + 0.05 && i < e.end - 0.05) {
        assert(y > 0, 'Gap in road surface ' + e.index)
        if (!e.trunk) assert(y > h - 0.001, 'Road cut ' + e.index)
      }
    }
}
let highest = 0,
  buried = 0,
  worst = 0
for (let i = 68.15; i < circuit - 68.16; i += 0.1811)
  for (let w of [-0.731, 0, 0.731]) {
    let { p } = atRail(i, w)
    const y = track(...p)
    const h = railDatum(p)
    const a = street(...p)
    all++
    highest = Math.max(highest, Math.abs(Math.max(h, a) - y))
    assert(y > 0, 'Missing rail at ' + i)
    if (y < a - 0.00001) buried++
    worst = Math.max(worst, a - y)
  }
for (let s of platforms.slice(1)) {
  const [x, z] = s.landing
  let y = floor(x + bell.x, z + bell.z)
  assert(Math.abs(y - boardLevel(s.landing)) < 0.021)
}
assert(buried < all * 0.002 && highest < 0.083)
console.log({ bytes, total, visible, tests, rail: all, highest, buried, worst })
