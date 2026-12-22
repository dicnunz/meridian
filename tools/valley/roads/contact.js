// Survey the stored, compressed curves, including both sides of the wrap.
// No hand-selected sample can substitute for checking every connection.
import assert from 'node:assert/strict'
import { readFileSync, writeFileSync } from 'node:fs'
import { C, wrapDelta } from '../../../src/roads/frame.js'
import { readNetwork, station, along, atStation, sample, angular } from '../../../src/roads/chain.js'
import { buildTiles, nearby, distance, projection } from '../../../src/roads/tiles.js'
const { min, max, abs, hypot } = Math
const packet = JSON.parse(readFileSync(process.argv[2] || 'qa/works/tmp/net.json'))
const now = performance.now()
const net = buildTiles(readNetwork(packet))
const { nodes, edges } = net
const places = nodes.filter(Boolean)
const seen = new Set([places[0]])
let mismatch = 0,
  angle = 0
const kinds = new Map(),
  elbows = []
for (let n of seen) {
  const arms = []
  const count = n.arms.length
  kinds.set(count, (kinds.get(count) || 0) + 1)
  assert(count >= 2 || n.flags & 8)
  for (let { edge: e, dir } of n.arms) {
    const a = e.a === n
    seen.add(a ? e.b : e.a)
    assert.equal(dir, a ? 1 : -1)
    const q = atStation(e, a ? e.lo : e.hi)
    const d = hypot(wrapDelta(q.x - n.x), q.z - n.z)
    mismatch = max(mismatch, d)
    arms.push([q.dx * dir, q.dz * dir])
  }
  if (count === 2) {
    const v = hypot(arms[0][0] + arms[1][0], arms[0][1] + arms[1][1])
    angle = max(angle, (Math.asin(v * 0.5) * 360) / Math.PI)
  } else if (count > 2) {
    for (let i = 0; i < count; i++)
      for (let j = 0; j < i; j++) {
        const a = arms[i],
          b = arms[j]
        const delta =
          (Math.abs(Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1])) * 180) / Math.PI
        if (delta < 25) elbows.push([n.i, n.j, i, j, delta])
      }
  }
}
assert.equal(seen.size, places.length)
assert(mismatch < 0.001 && angle < 0.018)
const connected = (a, b) => a.a === b.a || a.b === b.a || a.a === b.b || a.b === b.b
const crossing = new Map(),
  collisions = new Map()
let taps = 0,
  fastest = 0,
  resample = 0,
  gap = 0,
  curved = 0,
  position = 0,
  side = 0,
  bound = 0,
  visits = 0,
  wrapped = 0
const q = {},
  mark = {}
const edgeName = (e) => [e.a.i, e.a.j, e.b.i, e.b.j]
for (let e of edges) {
  const n = Math.ceil(e.length / 5.53)
  for (let j = 0; j <= n; j++) {
    const s = (e.length * j) / n,
      u = station(e, s)
    const k = angular(e, u)
    const off = (j % 2 ? 1 : -1) * ((j % 301) / 301) * 5.72
    const p = atStation(e, u, off, q)
    curved = max(curved, abs(k))
    resample = max(resample, abs(s - along(e, u)))
    fastest = max(fastest, abs(sample(e, u, 1)))
    const x = p.x + C * ((j % 3) - 1),
      z = p.z
    if (abs(p.x) > C * 0.5) wrapped++
    const a = projection(e, x, z, mark)
    side = max(side, abs(a.side - off))
    position = max(position, abs(a.u - u))
    let reach = distance(net, x, z) - abs(off)
    gap = max(gap, reach)
    if (reach > 0.064 && abs(z) < 49990) collisions.set(e.id, [...edgeName(e), x, z, off, reach])
    if (j % 7 === 0 && abs(z) < 49972) {
      const q = atStation(e, u, ((j % 3) - 1) * 29.47)
      bound = max(bound, distance(net, q.x, q.z) - 29.47)
    }
    if (j % 2 === 0) {
      let { x, z } = atStation(e, u)
      nearby(net, x, z, (f) => {
        if (f === e) return
        visits++
        const near = connected(e, f)
        if (near && min(s, e.length - s) < 75) return
        const d = projection(f, x, z, mark)
        if (d.distance < (near ? 15 : 38)) {
          const id = min(e.id, f.id) * 131072 + max(e.id, f.id)
          const old = crossing.get(id)
          if (!old || old.gap > d.distance)
            crossing.set(id, { a: edgeName(e), b: edgeName(f), near, x, z, gap: d.distance })
        }
      })
    }
    taps++
  }
}
const warnings = { elbows, crossing: [...crossing.values()], tiles: [...collisions.values()] }
const stats = {
  nodes: places.length,
  kinds: Object.fromEntries(kinds),
  taps,
  visits,
  wrapped,
  mismatch,
  angle,
  curved,
  fastest,
  gap,
  bound,
  resample,
  position,
  side,
  branches: elbows.length,
  crossings: crossing.size,
  tileFaults: collisions.size,
  ms: performance.now() - now,
}
writeFileSync('qa/lab/network-check.json', JSON.stringify({ stats, warnings }, null, 1))
console.log(stats)
assert(curved < 0.031 && resample < 0.001 && side < 0.0007)
if (process.argv.includes('--strict')) {
  assert(!crossing.size && !collisions.size)
  assert(position < 0.0001 && gap < 0.015 && bound < 0.201 && !elbows.length)
}
