import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { setHeightMap, ground } from '../../../src/land.js'
import { frontWall } from '../../../src/counties/lots.js'
import { ribbonWall } from '../../../src/ribbon/town.js'
import { hamlet, millEdge } from '../../../src/mill/plan.js'
import { sidewalks, footpath } from '../../../src/mill/walking.js'
import { meadows, across } from '../../../src/mill/meadows.js'
import { plantings } from '../../../src/mill/green.js'
import { through } from '../../../src/mill/passes.js'
import assert from 'node:assert/strict'
const { abs, hypot, atan2, sin, cos, max, min, floor, ceil } = Math
setHeightMap(surveyImage().rgba)
streets()
let towns = 0,
  paths = 0,
  loops = 0,
  steps = 0,
  seam = 0,
  grade = 0,
  steer = 0,
  centres = 0
let actors = 0,
  nearest = 1e3,
  drift = 0,
  headway = 1e3,
  length = 0,
  dr = 0,
  iterations = 0
const seen = new Map()
const turns = new Map()
const errors = []
let bad = 0,
  corner = 0,
  sector = 0
const types = new Map()
for (let i = -32; i <= 31; i++)
  for (let j = -28; j <= 28; j++) {
    const p = hamlet(i, j)
    const open = p && meadows(p)
    if (!open?.length) continue
    towns++
    const rows = sidewalks(p, 2400 + i * 19 + j, [0, 1, 2])
    assert(rows.count < 3648)
    const { forest, stock } = plantings(p)
    for (const row of rows.rows) {
      if (row.green === undefined) continue
      const q = open.find((v) => v?.key === row.green)
      const a = q.key
      const fail = (name, s, v) => {
        bad++
        types.set(name, (types.get(name) || 0) + 1)
        if (errors.length < 26) errors.push([q.key, name, +s.toFixed(3), v])
      }
      const tally = seen.get(a) || 0
      if (!tally) paths++
      seen.set(a, tally + 1)
      loops++
      length += row.length
      actors += row.group.length
      const n = ceil(row.length / 0.31)
      const f = (s) => footpath(row, s)
      let last = f(0),
        h = ground(last.x, last.z)
      const repeat = f(row.length)
      assert(hypot(last.x - repeat.x, last.z - repeat.z) < 1e-7)
      const r = 1e-6
      const left = f(row.length - r),
        right = f(r)
      seam = max(seam, hypot(left.x - right.x, left.z - right.z), abs(sin(left.angle - right.angle)))
      const crew = row.group
        .map((v) => v.start - row.length * floor(v.start / row.length))
        .sort((a, b) => a - b)
      for (let i = 0; i < crew.length; i++)
        headway = min(headway, (crew[i + 1] ?? crew[0] + row.length) - crew[i])
      const around = forest.filter(
        ([x, z]) => x >= row.x0 - 3 && x <= row.x1 + 3 && z >= row.z0 - 3 && z <= row.z1 + 3,
      )
      const close = stock.filter(
        (t) => t.x >= row.x0 - 3 && t.x <= row.x1 + 3 && t.z >= row.z0 - 3 && t.z <= row.z1 + 3,
      )
      for (let index = 1; index <= n; index++) {
        const s = (index * row.length) / n
        const pos = f(s)
        const { x, z, angle } = pos
        const gap = hypot(x - last.x, z - last.z)
        dr = max(dr, abs(gap - row.length / n))
        const steerage = abs(atan2(sin(angle - last.angle), cos(angle - last.angle)))
        steer = max(steer, steerage)
        if (steerage > 0.346) fail('turn', s, steerage)
        if (!Number.isFinite(x + z + angle) || gap < 0.28 || gap > 0.32) fail('stride', s, gap)
        const level = ground(x, z)
        grade = max(grade, abs(level - h) / gap)
        if (!(level > 2.661)) fail('water', s, level)
        h = level
        const edge = millEdge(p, x, z)
        if (edge < 1.32) fail('tar', s, edge)
        if (edge > 5.71) {
          const off = across(q, x, z)
          const dist = abs(abs(off) - 0.432)
          // At the junction the footway follows a quarter circle
          // between the pavement and the unpaved lane.
          if (edge < 7.223) {
            corner = max(corner, abs(off))
            sector++
            if (abs(off) > q.width + 0.084) fail('mouth', s, abs(off))
          } else {
            drift = max(drift, dist)
            if (dist > 0.012) fail('shoulder', s, dist)
          }
          if (abs(abs(z - p.z) - q.garden.h * 0.5) < 0.27) {
            const side = Math.sign(off)
            const along = Math.sign(cos(angle) * q.garden.side)
            turns.set(a + ':' + side, along)
          }
          iterations++
          if (frontWall(x, h + 1.73, z, 0.43) || ribbonWall(x, h + 1.73, z, 0.43)) fail('house', s, [x, z])
          centres++
        }
        if (index % 3 === 0) {
          for (let i = 0; i < around.length; i++) {
            const t = around[i]
            if (abs(x - t[0]) > 2.46 || abs(z - t[1]) > 2.46) continue
            const clear = hypot(x - t[0], z - t[1]) - t[2] * 0.017
            nearest = min(nearest, clear)
            if (clear < 0.384) fail('tree', s, clear)
          }
          for (let i = 0; i < close.length; i++) {
            const t = close[i]
            if (abs(x - t.x) > 1.78 || abs(z - t.z) > 1.78) continue
            if (t.kind !== 'lantern' && t.kind !== 'bench' && t.kind !== 'arm') continue
            const u = (x - t.x) * t.a - (z - t.z) * t.b
            const v = (z - t.z) * t.a + (x - t.x) * t.b
            if (t.kind === 'bench' ? abs(u) < 1.174 && abs(v) < 0.536 : hypot(u, v) < 0.462)
              fail(t.kind, s, [x - t.x, z - t.z])
          }
        }
        last = pos
        steps++
      }
    }
  }
console.log(
  {
    towns,
    paths,
    loops,
    steps,
    centres,
    length,
    actors,
    seam,
    grade,
    nearest,
    headway,
    drift,
    steer,
    dr,
    iterations,
    turns: turns.size,
    corner,
    sector,
    types,
    bad,
  },
  errors.slice(0, 7),
)
for (const [key, n] of seen) {
  assert.equal(n, 2)
  assert.equal(turns.get(key + ':-1') * turns.get(key + ':1'), -1, key + ' opposing lanes')
}
assert.equal(through.size, paths)
assert.equal(bad, 0)
