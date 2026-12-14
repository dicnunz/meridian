import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, hash } from '../src/land.js'
import { titles } from '../src/borough/titles.js'
import { skin } from '../src/borough/bond.js'
import { mirrorSurvey } from '../src/borough/mirrors.js'
import { nx, nz, step, u0, v0 } from '../src/borough/lustre.js'
import { local } from '../src/borough/surveyor.js'
const { abs, min, max, cos, sin, floor } = Math
setHeightMap(readFileSync(process.argv[2]))
const { blocks, stock } = titles()
for (let block of blocks) skin(block)
console.time('Build mirror library')
let { tiles, planes, count } = mirrorSurvey(stock)
console.timeEnd('Build mirror library')
assert(planes.every(Number.isFinite))
assert.equal(tiles.length, nx * nz * 4)
for (let i = 0; i < tiles.length; i += 4) assert(tiles[i] + tiles[i + 1] * 256 < count)
let tests = 0,
  found = 0,
  visible = 0,
  miss = 0,
  wrong = 0,
  probes = 0,
  close = 0,
  crisp = 0,
  slots = 0
const path = new Int32Array(15)
let hits = 0,
  reflect = 0,
  field = 0
const bad = []
function check(x, z, y, u, v, w, name) {
  function plane(id) {
    let i = id * 16
    let f = planes[i + 2] * u + planes[i + 3] * v
    if (f >= -0.015) return Infinity
    let d = (planes[i + 2] * (planes[i] - x) + planes[i + 3] * (planes[i + 1] - z)) / f
    if (d < 0.429 || d > 132) return Infinity
    let a = abs((x + d * u - planes[i]) * planes[i + 3] - (z + d * v - planes[i + 1]) * planes[i + 2])
    if (a > planes[i + 4] + 0.032) return Infinity
    let h = y + w * d
    if (h < planes[i + 5] - 0.792 || h > planes[i + 7] + 0.179) return Infinity
    return d
  }
  let exact = Infinity,
    index = 0
  for (let id = 1; id < count; id++) {
    const hit = plane(id)
    if (hit < exact) {
      index = id
      exact = hit
    }
  }
  let result = Infinity,
    number = 0
  let s = 1.482,
    last = -1,
    observed = []
  for (let j = 0; j < 12; j++) {
    const px = x + u * s,
      pz = z + v * s,
      py = y + w * s
    if (py > 214 || py < 0 || s > 132) break
    let a = min(nx - 1, max(0, floor((px + u0) / step)))
    let b = min(nz - 1, max(0, floor((pz + v0) / step)))
    let at = 4 * (b * nx + a),
      d = tiles[at + 2] / 16,
      id = tiles[at] + tiles[at + 1] * 256
    probes++
    observed.push([id, s.toFixed(2), d])
    if (d < 3.72 + 0.037 * s && id > 0 && id !== last) {
      last = id
      slots++
      let hit = plane(id)
      if (hit < s + 10.86) {
        result = hit
        number = id
        path[j]++
        break
      }
    }
    s += max(1.692 + 0.111 * s, d - 0.346)
  }
  tests++
  if (exact < Infinity) {
    visible++
    if (result < Infinity) found++
    const right = abs(result - exact) < 0.21
    if (!right) {
      if (result < Infinity) wrong++
      else miss++
      if (bad.length < 4) bad.push({ name, x, z, y, u, v, w, exact, index, result, number, observed })
    }
    if (exact < 51) {
      close++
      if (right) crisp++
    }
    if (exact < 33 && abs(w) < 0.571) {
      hits++
      if (right) reflect++
    }
  }
}
for (let b of stock) {
  let q = b.facade
  if (q.annex) continue
  for (let j = 0; j < 10; j++) {
    let t = (hash(b.id, j, 789) - 0.5) * 2.481
    let [x, z] = local(q, q.w * (hash(b.id, j, 69) - 0.5) * 0.91, 0.011)
    let [u, v] = [q.out[0] * cos(t) - q.out[1] * sin(t), q.out[0] * sin(t) + q.out[1] * cos(t)]
    let y = b.base + min(j === 0 || j >= 7 ? 2.452 : hash(b.id, j, 562) * (b.top - b.base), 16)
    const slope = (j < 5 ? 0.95 : 0.34) * hash(b.id, j, 49) - (j < 5 ? 0.181 : 0.107)
    check(x, z, y, u, v, slope, b.id)
  }
}
console.log({
  count,
  tests,
  visible,
  found,
  wrong,
  miss,
  overall: (found - wrong) / visible,
  close,
  crisp,
  within51: crisp / close,
  within33: reflect / hits,
  average: probes / tests,
  records: slots / tests,
  path,
})
if (process.argv.includes('--details')) console.dir(bad, { depth: 4 })
assert(visible > 5500)
assert(crisp / close > 0.964)
assert(reflect / hits > 0.942)
