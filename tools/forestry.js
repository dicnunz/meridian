import { strict as assert } from 'node:assert'
import { surveyImage } from './encode.js'
import { readFileSync } from 'node:fs'
import { setHeightMap } from '../src/land.js'
import { bell } from '../src/bell/survey.js'
import { treeWalk } from '../src/borough/planting.js'
import { streetPlan } from '../src/borough/streetPlan.js'
import { clearance } from '../src/borough/space.js'
import { signals } from '../src/borough/semaphore.js'
import { roadworks } from '../src/borough/works.js'
import { ridge } from '../src/borough/grade.js'
import { districts, tiles, registerGround } from '../src/borough/feet.js'
import { crownModels } from '../src/crown.js'
import { clamp, dist } from '../src/borough/axis.js'
const { min, max, sin, cos, hypot, abs } = Math
setHeightMap(
  !process.argv[2] || process.argv[2] === '-' ? surveyImage().rgba : readFileSync(process.argv[2]),
)
for (let [g] of roadworks(ridge())) if (g.userData.steps) registerGround(tiles(g, g.userData.steps))
const solid = clearance(),
  get = (x, z, h) => districts(x + bell.x, z + bell.z, h)
const plan = streetPlan(get, solid, signals()),
  trees = treeWalk(get, solid, plan)
const stock = crownModels(
  new Int16Array(new Uint8Array(readFileSync(process.argv[3] || 'assets/trees.dat')).buffer),
)
assert.equal(stock.length, 12)
let fails = 0,
  bins = {}
function fail(...x) {
  if (fails++ < 8) console.log('Issue', x)
}
const smooth = (x) => (3 - 2 * clamp(x)) * clamp(x) ** 2
const px = (q) => q.map((v) => +v.toFixed(3))
let total = 0,
  vertices = 0,
  clear = 1000,
  width = 0,
  stem = 0,
  rootMax = 0,
  ledge = -100,
  steep = 0,
  margin = 100,
  stable = 0,
  outer = 0
for (let [i, q] of trees.sites.entries()) {
  const { crown, e, p, a, v, guard, du, dv } = q
  const curb = dist(e.line.at(e.begin + q.s), p) - e.w
  const [x, h, z, f, w, y, , id, t, flip, lift] = crown
  const mesh = stock[id]
  const pos = mesh.attributes.position
  const u = (bins[id] ||= [0, 0, 99, 99, 0, 0, 0])
  total += mesh.index.count / 3
  let low = 1e6,
    face = -1e6
  for (let j = 0; j < pos.count; j++) {
    vertices++
    const level = pos.getY(j)
    const ht = level * y + lift * (1 - clamp(level)) * smooth(level / 0.126)
    const X = pos.getX(j) * w * flip,
      Z = pos.getZ(j) * w
    const radius = hypot(X, Z)
    const offset = (X * cos(f) + Z * sin(f)) * v[0] + (Z * cos(f) - X * sin(f)) * v[1]
    if (ht > 0 && ht < 0.079) rootMax = max(radius, rootMax)
    const toBack = offset + (e.walk - curb)
    margin = min(margin, toBack)
    if (toBack < -0.216) outer++
    u[2] = min(u[2], toBack)
    if (ht > 0.079 && ht < 1.11) {
      u[0] = max(u[0], radius / w)
      if (guard) u[1] = max(u[1], radius / trees.grates[i][4])
    }
    if (ht > 0.24 && ht < 1.93) {
      u[4] = max(u[4], radius / w)
    }
    if (ht > 0.0 && ht < 0.081) u[6] = max(u[6], radius / w)
    u[5] = max(u[5], -offset / w)
    if (ht > 0 && ht < 1.1 && guard) face = max(face, radius)
    if (ht > 0.24 && ht < 1.99) stem = max(stem, radius)
    if (mesh.attributes.info.getX(j) < -0.5) continue
    low = min(low, ht)
  }
  u[3] = min(u[3], low)
  stable += +guard
  width = max(width, face)
  clear = min(clear, low)
  if (low < 2.43) fail('Low leaf', id, low, px(p))
  if (face > 0 && face > 0.289 * trees.grates[i][4])
    fail('Guard radius', face, trees.grates[i][4], id, e.index)
  for (let k = 0; k < 48; k++) {
    const u = 0.694 * cos((k * Math.PI) / 24) * trees.grates[i][4],
      r = 0.694 * sin((k * Math.PI) / 24) * trees.grates[i][4]
    const g = get(x + u * cos(a) + r * sin(a), z + r * cos(a) - u * sin(a), -100)
    const delta = g - (h + du * u + dv * r)
    steep = max(steep, abs(du), abs(dv))
    ledge = max(ledge, abs(delta))
    if (abs(delta) > 0.034) fail('Tilt', id, px(p), delta)
  }
}
console.log({
  trees: trees.sites.length,
  stable,
  total,
  vertices,
  clear,
  width,
  stem,
  rootMax,
  ledge,
  steep,
  margin,
  outer,
  fails,
})
console.log(Object.fromEntries(Object.entries(bins).map(([k, v]) => [k, px(v)])))
assert.equal(outer, 0)
assert.equal(fails, 0)
