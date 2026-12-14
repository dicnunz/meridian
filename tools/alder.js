import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { ground, floor, setHeightMap, developed, jetty } from '../src/land.js'
import { contact } from '../src/batch.js'
import {
  paths,
  alder,
  networkLength,
  pathAtlas,
  woodSites,
  onPier,
  overlook,
  alongTrail,
  nearestPath,
} from '../src/alder.js'
import { junctions, markers, benches, trailSeat } from '../src/wayfinding.js'
import { furniture } from '../src/alderWalk.js'
import { ruts } from '../src/ruts.js'
import { treadAt } from '../src/footfall.js'
import { nearWater, launch, moor, openWater } from '../src/sailing.js'

setHeightMap(readFileSync(process.argv[2] || '/tmp/heights'))
const farm = ruts(),
  { bytes, width, height } = pathAtlas(farm)
assert.equal(width, 1024)
assert.equal(height, 768)
for (let j = 0; j < 320; j++) {
  const original = farm.subarray(j * 1024, (j + 1) * 1024)
  assert.deepEqual(bytes.subarray(j * 4096, j * 4096 + 1024), original)
}
const furnitureMeshes = furniture().map((r) => r[0])
const bounds = furnitureMeshes.flatMap((g) => g.userData.bounds)
for (const g of furnitureMeshes) {
  for (const { array } of Object.values(g.attributes)) assert(array.every(Number.isFinite))
  assert(g.getIndex().array.every((n) => n < g.getAttribute('position').count))
}
const counts = furnitureMeshes.map((g) => g.getIndex().count / 3)
function trace(x, z) {
  const u = x - alder.x - 56 - 0.5,
    v = z - alder.z + 24 - 0.5
  const i = Math.floor(u),
    j = Math.floor(v)
  const r = (a, b) => (bytes[4 * (a + 256 + b * 1024)] / 255) * 10 - 4
  return (
    r(i, j) * (1 - u + i) * (1 - v + j) +
    r(i + 1, j) * (u - i) * (1 - v + j) +
    r(i, j + 1) * (1 - u + i) * (v - j) +
    r(i + 1, j + 1) * (u - i) * (v - j)
  )
}
let samples = 0,
  worst = -Infinity,
  bankError = 0,
  grade = 0,
  totalClimb = 0
const conflicts = []
function clear(x, z, pad = 0.309) {
  const g = bounds.find((b) => contact(b, x, z, pad))
  if (g) conflicts.push([x - alder.x, z - alder.z, g[0] - alder.x, g[2] - alder.z])
}
for (const path of paths) {
  let h = 0
  for (let k = 0; k <= Math.ceil(path.length * 5); k++) {
    const d = Math.min(k / 5, path.length)
    const q = alongTrail(path.index, d)
    const { x, z } = q
    const b = ground(x, z)
    if (k) {
      grade = Math.max(grade, Math.abs(b - h) / (d - (k - 1) / 5))
      totalClimb += Math.max(0, b - h)
    }
    h = b
    assert(b > 1.55)
    assert(developed(x, z, 0))
    assert(nearestPath(x, z).distance < 1e-7)
    const actual = trace(x, z)
    assert(actual < -0.263)
    worst = Math.max(actual, worst)
    if (path.index !== 0) {
      for (const s of [-path.width, path.width]) {
        const a = x + q.v * s,
          c = z - q.u * s
        const edge = nearestPath(a, c)
        if (
          Math.abs(edge.edge) < 0.001 &&
          Math.abs(edge.along - d) < 4 &&
          edge.id === q.index &&
          Math.abs(trace(a, c)) < 0.329
        ) {
          bankError = Math.max(bankError, Math.abs(trace(a, c)))
        }
      }
    }
    if (d > 1.142 && !(q.index === 3 && path.length - d < 0.31))
      assert.equal(treadAt({ y: b + 1.72 }, x, z), 'gravel')
    clear(x, z, 0.791)
    samples++
  }
}
assert(grade < 0.08)
assert(networkLength > 2706 && networkLength < 2708)
assert.equal(markers.length, 57)
for (const x of junctions) {
  assert(x.clearance > 0.33)
  assert.equal(x.arms.length, 3)
  for (const q of x.arms) assert(q.distance > 63)
}
for (const spot of benches) {
  const p = { x: spot.x + Math.sin(spot.angle), z: spot.z + Math.cos(spot.angle), y: spot.y + 1.72 }
  const chair = trailSeat(p)
  assert(chair?.spot.trail)
  assert(Math.abs(chair.c.x - spot.x) < 0.01)
  clear(p.x, p.z)
}
for (let i = 0; i <= 3408; i++) {
  const q = onPier(0, i * 0.01)
  if (i <= 3300) clear(q.x, q.z, 0.815)
  if (i >= 3375) assert(bounds.some((box) => contact(box, q.x, q.z, 0.28)))
  assert.equal(floor(q.x, q.z), overlook.y)
  assert.equal(treadAt({ y: overlook.y + 1.72 }, q.x, q.z), 'wood')
  assert(jetty(q.x, q.z, 0.019))
}
for (let d = 30.74; d < 34; d += 0.152) {
  const q = onPier(0, d)
  let p = { mode: 'walk', ...q, y: floor(q.x, q.z) + 1.72, yaw: 1 }
  assert(nearWater(p))
  launch(p)
  assert.equal(p.mode, 'boat')
  assert(openWater(p.x, p.z))
  assert(Math.hypot(p.x - q.x, p.z - q.z) < 11)
  const m = moor(p)
  assert.equal(m.x, woodSites[0].x)
  assert.equal(m.z, woodSites[0].z)
}
console.log({
  samples,
  grade,
  totalClimb,
  networkLength,
  worst,
  bankError,
  boards: markers.length,
  triangles: counts.reduce((a, b) => a + b),
  conflicts: conflicts.length,
  first: conflicts.slice(0, 3),
})
assert.equal(conflicts.length, 0)
