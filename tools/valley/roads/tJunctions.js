// Sight lines, width and registration for the two-way arrows. Compare
// the two independently streamed tile sizes at their actual boundaries.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { surveyImage } from '../../encode.js'
import { C, mod, hash, rng, setHeightMap, roadGap, wrap } from '../../../src/land.js'
import { streets } from '../../../src/roads/state.js'
import { panelContact, backboard, centre } from '../../../src/roads/backboard.js'
import { Batch } from '../../../src/batch.js'
import { treeSites } from '../../../src/valley/treeSites.js'
import {
  endBoard,
  roadsideAt,
  roadsideBarrier,
  fenceSize,
  signSightlines,
  masksSign,
} from '../../../src/fences.js'
import { traceMotorways } from '../../../src/parkway/corridors.js'
import { motorSurvey } from '../../../src/parkway/foundations.js'
import { rightOfWay } from '../../../src/parkway/rightOfWay.js'
import { swaths } from '../../../src/parkway/swath.js'
import { sitPiers } from '../../../src/parkway/piers.js'
import { factoryWay } from '../../../src/works/approach.js'
const { floor, hypot, abs, sin, min, max, PI, round } = Math
const strict = !process.argv.includes('--probe')
const { x: ux, z: uz } = factoryWay[0]
const nTiles = 512,
  span = C / nTiles
const rand = (i, j) => rng((hash(mod(i, 512), j, 592) * 1e8) | 0)
const time = performance.now()
setHeightMap(process.env.SURVEY ? readFileSync(process.env.SURVEY) : surveyImage().rgba)
const net = streets()
const ramps = motorSurvey(traceMotorways())
swaths(ramps)
sitPiers(ramps.columns)
rightOfWay(ramps)
const stats = {
  three: 0,
  signs: 0,
  boards: 0,
  works: 0,
  approach: 0,
  blocked: 0,
  clash: 0,
  roots: 0,
  forests: 0,
  near: Infinity,
  nearest: Infinity,
}
const fail = {}
function missed(what, o, detail) {
  const v = (fail[what] ??= { count: 0, list: [] })
  if (v.list.length < 3) v.list.push([o?.kind, o?.a?.x, o?.a?.z, detail])
  v.count++
}
function geometry() {
  const B = new Batch()
  backboard(B, { a: { x: 0, y: 0, z: 0, dx: 1, dz: 0 }, seed: 1 })
  const triangles = B.i.length / 3
  let area = 0,
    reverse = 0
  for (let j = 0; j < B.i.length; j += 3) {
    const pts = B.i.slice(j, j + 3).map((v) => B.p.slice(v * 3, v * 3 + 3))
    if (pts.some((p) => abs(p[0] - 0.104) > 1e-8)) continue
    const [[, a, b], [, u, v], [, m, n]] = pts
    const s = (u - a) * (n - b) - (v - b) * (m - a)
    area += abs(s) * 0.5
    if (s < -0.00000001) reverse++
  }
  const expected = 4 * 0.846 * 0.418 - (4 - 8 * sin(PI / 8)) * 0.082 ** 2
  assert(abs(expected - area) < 1e-7)
  assert.equal(reverse, 0)
  console.log({ triangles, area, expected })
}
geometry()
const surveys = new Set(),
  tiles = new Map()
const atStamp = (q) => round(1000 * wrap(q.a.x)) + ':' + round(1000 * q.a.z)
function sample(x, z, range) {
  for (const o of signSightlines(x - range, z - range, range * 2)) {
    const key = atStamp(o)
    if (surveys.has(key)) continue
    surveys.add(key)
    let a = o.a
    const i = floor(a.x / fenceSize),
      j = floor(a.z / fenceSize)
    if (!roadsideAt(i, j).some((t) => t.kind === o.kind && atStamp(t) === key))
      missed('registration', o, [i, j])
    stats.signs++
    for (let u = floor((a.x - 7.65) / span); u <= floor((a.x + 7.65) / span); u++)
      for (let v = floor((a.z - 7.65) / span); v <= floor((a.z + 7.65) / span); v++)
        tiles.set(u + 4096 * v, [u, v])
    if (o.kind !== endBoard) continue
    stats.boards++
    if (hypot(ux - a.x, uz - a.z) < 13) {
      stats.works++
      assert(abs(a.x + 48.227) < 0.01)
    } else {
      const target = net.nodes[o.seed]
      assert(target && target.arms.length === 3)
      const dir = wrap(target.x - a.x) * a.dx + (target.z - a.z) * a.dz
      assert(dir > 7.35 && dir < 11.55)
    }
    assert(abs(hypot(a.dx, a.dz) - 1) < 0.0001)
    for (const s of [-0.814, -0.36, 0, 0.36, 0.814]) {
      const x = a.x + s * a.dz,
        z = a.z - s * a.dx,
        y = a.y + centre
      const near = roadGap(x, z)
      if (near < 6.818) missed('road', o, near)
      stats.near = min(stats.near, near)
      assert(panelContact(o, x, y, z, 0.092))
      assert(roadsideBarrier(x, y, z, 0.123))
      assert(roadsideBarrier(x, y, z, 0.123, true))
      assert(!panelContact(o, x, y + 1.86, z, 0.092))
      assert(!panelContact(o, x, y - 1.37, z, 0.092))
      for (let ox = floor((x - 6) / fenceSize); ox <= floor((x + 6) / fenceSize); ox++)
        for (let oz = floor((z - 6) / fenceSize); oz <= floor((z + 6) / fenceSize); oz++)
          for (const b of roadsideAt(ox, oz)) {
            if (b === o || atStamp(b) === key) continue
            const dx = x - b.a.x,
              dz = z - b.a.z
            const u = b.rr ? max(0, min(1, (dx * b.dx + dz * b.dz) / b.rr)) : 0
            const near = hypot(dx - u * b.dx, dz - u * b.dz) - b.r
            if (near < 0.124) {
              missed('clash', o, [b.kind, near])
              stats.clash++
            }
            stats.nearest = min(stats.nearest, near)
          }
      stats.approach++
    }
  }
}
sample(ux, uz, 18)
for (const n of net.nodes) {
  if (!n || n.arms.length < 3) continue
  if (n.arms.length === 3) stats.three++
  sample(n.x, n.z, 118)
}
console.log(
  'Installed',
  stats.boards,
  'surveys',
  surveys.size,
  'groves',
  tiles.size,
  'elapsed',
  round((performance.now() - time) / 1000),
)
if (!process.argv.includes('--roads')) {
  for (const [i, j] of tiles.values()) {
    const x = i * span,
      z = j * span
    const objects = signSightlines(x, z, span)
    const data = treeSites(x, z, span, rand(i, j))
    for (const [a, , b, w, m] of data) {
      stats.roots++
      if (masksSign(objects, a, b, w, m)) {
        const hit = objects.find((q) => masksSign([q], a, b, w, m))
        missed('masked', hit, [a, b, w, m])
        stats.blocked++
      }
    }
    for (const o of objects) if (o.kind === endBoard && !surveys.has(atStamp(o))) missed('extra', o, [x, z])
    stats.forests++
    if (stats.forests % 1200 === 0)
      console.log('forests', stats.forests, 'elapsed', round((performance.now() - time) / 1000))
  }
}
console.log(stats)
console.log(JSON.stringify(fail))
if (strict) {
  assert.equal(stats.works, 1)
  assert.equal(stats.boards, 609)
  assert(stats.boards <= stats.three + 1)
  assert.equal(stats.approach, stats.boards * 5)
  if (!process.argv.includes('--roads')) assert(stats.roots > 500000)
  assert(!Object.keys(fail).length)
}
