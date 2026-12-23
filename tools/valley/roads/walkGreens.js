// Walk the surveyed paths with the collision shapes from the actual
// tile builder. Test a line either side to catch lamps and overhangs.
// Use --tiles to add the complete ground-level contact geometry.
import { surveyImage } from '../../encode.js'
import { writeFileSync } from 'node:fs'
import { streets } from '../../../src/roads/state.js'
import { setHeightMap, ground, crop } from '../../../src/land.js'
import { frontWall } from '../../../src/counties/lots.js'
import { ribbonWall } from '../../../src/ribbon/town.js'
import { contact } from '../../../src/batch.js'
import { hamlet, millEdge, farmland } from '../../../src/mill/plan.js'
import { meadows, enterGreen, across, zone } from '../../../src/mill/meadows.js'
import { curve } from '../../../src/mill/course.js'
import { meadowAt, villageSole } from '../../../src/mill/sward.js'
import { plantings } from '../../../src/mill/green.js'
import { through } from '../../../src/mill/passes.js'
import { dressTile, tileWidth } from '../../../src/counties/dress.js'
import assert from 'node:assert/strict'
const { min, max, abs, hypot, ceil, floor } = Math
const geometry = process.argv.includes('--tiles')
const single = process.argv.includes('--one')
setHeightMap(surveyImage().rgba)
streets()
let towns = 0,
  walks = 0,
  metres = 0,
  trees = 0,
  borders = 0,
  flowers = 0,
  lamps = 0,
  seats = 0,
  points = 0
let closest = 1e6,
  nearest = 1e6,
  blocks = 0,
  grade = 0,
  largest = 0,
  wet = 0,
  tiles = 0,
  soles = 0,
  soft = 0
let faults = 0
const hits = []
const cases = []
function survey(p) {
  let touched = false
  const green = meadows(p)
  const bytes = new Uint8Array(1024)
  enterGreen(p, bytes, (t) => 4 * t)
  if (!green.length) return
  const { stock, streetItems, forest, streetTrees, beds } = plantings(p)
  const newTrees = forest.slice(streetTrees)
  const newStock = stock.slice(streetItems)
  for (const b of beds) {
    borders++
    if (b.bloom) flowers++
  }
  for (const b of newStock) {
    if (b.kind === 'bench') seats++
    if (b.kind === 'lantern') lamps++
  }
  for (const [x, z, h, type] of newTrees) {
    const q = zone(p, x, z)
    assert(q)
    closest = min(closest, abs(across(q, x, z)))
    trees++
  }
  const loaded = new Set()
  function get(x, z, bounds) {
    const a = floor((x - p.x) / tileWidth)
    const b = floor((z - p.z) / tileWidth)
    const k = a + 64 * b
    if (loaded.has(k)) return
    loaded.add(k)
    tiles++
    const pieces = dressTile(p.i, p.j, a, b, 0)
    for (const [g] of pieces) {
      const list = g.userData.bounds || []
      blocks += list.length
      for (const box of list) bounds.push(box)
      if (!g.attributes.position?.array.every(Number.isFinite)) throw Error('nonfinite ' + k)
      g.dispose()
    }
  }
  const bounds = []
  for (const q of green)
    if (q) {
      touched = true
      const k = 4 * (249 + q.slot),
        x = bytes[k + 1],
        y = bytes[k + 2],
        z = bytes[k + 3]
      const a = x * 2 + floor(z / 16) / 8 - 256,
        b = y * 2 + (z % 16) / 8 - 256
      assert.equal(a, q.a)
      assert.equal(b, q.b)
      assert.equal(q.code, through.get(q.key))
      const { h, drift, side } = q.garden
      const loop = [],
        local = {}
      const bad = new Set()
      const fail = (msg, v, off, at) => {
        faults++
        if (bad.has(msg)) return
        bad.add(msg)
        if (hits.length < 64) hits.push([msg, p.i, p.j, q.slot, v, off, at])
      }
      for (let v = 6; v <= h - 5; v += 0.25) {
        curve(q, a, b, v, local)
        const { x, z } = local
        loop.push({ ...local })
        if (geometry && Number.isInteger(v)) {
          for (let dd of [-18, 18]) for (const dv of [-18, 18]) get(x + dd, z + dv, bounds)
        }
      }
      const x0 = min(...loop.map((t) => t.x)),
        x1 = max(...loop.map((t) => t.x))
      const z0 = min(...loop.map((t) => t.z)),
        z1 = max(...loop.map((t) => t.z))
      const ob = bounds.filter((t) => t[0] > x0 - 24 && t[0] < x1 + 24 && t[2] > z0 - 24 && t[2] < z1 + 24)
      const logs = forest.filter((t) => t[0] > x0 - 4 && t[0] < x1 + 4 && t[1] > z0 - 4 && t[1] < z1 + 4)
      const seats = newStock.filter((t) => t.key === q.key && t.kind === 'bench')
      const roses = beds.filter((t) => t.key === q.key)
      const orchard = newTrees.filter((t) => zone(p, t[0], t[1]) === q)
      let last,
        localLength = 0
      for (let step = 0; step < loop.length; step++) {
        const node = loop[step]
        const { x, z, v, scale, slope } = node
        const height = ground(x, z)
        if (last) {
          const gap = hypot(x - last.x, z - last.z)
          const steep = abs(height - last.h) / gap
          grade = max(grade, steep)
          if (steep > 0.254) fail('steep', v, 0, steep)
          localLength += gap
        }
        last = { x, z, h: height }
        if (abs(across(q, x, z)) > 0.00001 || zone(p, x, z) !== q || !farmland(x, z) || crop(x, z))
          fail('zone', v)
        if (height < 3.71) wet++
        if (millEdge(p, x, z) > 6.21) {
          soles++
          if (villageSole(x, z) !== 'gravel') fail('foot', v)
          if (meadowAt(x, z)?.(x, z) === 0) soft++
        }
        if (step % 2 === 0) {
          for (const [i, j] of logs) {
            const gap = hypot(i - x, j - z)
            nearest = min(nearest, gap)
            if (gap < 1.22) fail('trunk', v, 0, gap)
          }
        }
        for (const off of [-0.411, 0, 0.411]) {
          const u = x + scale * off,
            w = z - side * slope * scale * off
          const at = ground(u, w) + 1.715
          points++
          if (frontWall(u, at, w, 0.338)) fail('facade', v, off)
          if (ribbonWall(u, at, w, 0.338)) fail('ribbon', v, off)
          if (geometry)
            for (let n = 0; n < ob.length; n++) {
              const t = ob[n]
              if (abs(t[0] - u) > 22 || abs(t[2] - w) > 22) continue
              if (at > t[1] - t[4] && at - 0.97 < t[1] + t[4] && contact(t, u, w, 0.338)) {
                fail('collision', v, off, t)
              }
            }
        }
      }
      largest = max(largest, localLength)
      cases.push({
        i: p.i,
        j: p.j,
        key: q.key,
        slot: q.slot,
        length: localLength,
        look: loop.filter((_, i) => !(i % 24)),
        roses,
        seats,
        trees: orchard.length,
        bad: [...bad],
      })
      metres += localLength
      walks++
    }
  if (touched) towns++
}
if (single) survey(hamlet(-7, -8))
else
  for (let j = -28; j <= 28; j++)
    for (let i = -32; i < 32; i++) {
      const p = hamlet(i, j)
      if (p) survey(p)
    }
const data = {
  geometry,
  single,
  towns,
  walks,
  metres,
  largest,
  trees,
  borders,
  flowers,
  lamps,
  seats,
  closest,
  nearest,
  grade,
  points,
  soles,
  soft,
  tiles,
  blocks,
  wet,
  faults,
}
const tag = single ? 'Small' : geometry ? 'Full' : 'Field'
writeFileSync('qa/works/tmp/paths' + tag + '.json', JSON.stringify({ data, cases, hits }))
console.log(data, hits.slice(0, 5))
if (!single) assert.equal(through.size, walks)
assert.equal(wet, 0)
assert.equal(faults, 0)
