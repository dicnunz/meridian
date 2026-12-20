import { minimumHeight } from '../../src/flying.js'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { setHeightMap, ground, wrap } from '../../src/land.js'
import { Batch, contact } from '../../src/batch.js'
import { blockBook, recordWidth } from '../../src/counties/outline.js'
import { frontWall, point, frontAt } from '../../src/counties/lots.js'
import { hamlet } from '../../src/mill/plan.js'
import { millPlots, millBuilding } from '../../src/mill/plots.js'
import { plantings } from '../../src/mill/green.js'
import { elevator, stairProfile, millContact, townName, roots, ends, labels } from '../../src/mill/works.js'
import { raiseMill, nameBoards, townGate } from '../../src/mill/granary.js'
const { abs, min, max, cos, sin, hypot } = Math
setHeightMap(readFileSync(process.argv[2] || 'qa/city.rgba'))
const names = new Set(),
  mills = new Set()
assert.equal(new Set(roots).size, 64)
assert.equal(new Set(ends).size, 64)
for (let i = -32; i < 32; i++)
  for (let j = -32; j < 32; j++) {
    const title = townName({ i, j })
    assert(title.length < 25 && !title.includes('undefined'))
    assert.equal(townName({ i: i - 64, j }), title)
    assert(!names.has(title))
    names.add(title)
  }
const report = {
  towns: 0,
  sites: 0,
  placement: 0,
  hits: 0,
  gates: 0,
  aprons: 0,
  bores: 0,
  door: 0,
  uv: 0,
  verts: 0,
  mesh: 0,
  maximum: 0,
  draws: 0,
}
let depth = 1e7,
  step = 0,
  channel = 1e6,
  door = 1e6
function bounds(g) {
  const { position, uv, tint } = g.attributes
  assert(g.index?.count % 3 === 0)
  assert.equal(position.count, uv.count)
  assert.equal(position.count, tint.count)
  for (let a of [position, tint, uv]) assert(a.array.every(Number.isFinite))
  report.verts += position.count
  report.mesh += g.index.count / 3
  report.draws++
}
for (let i = -32; i < 32; i++)
  for (let j = -28; j <= 28; j++) {
    const p = hamlet(i, j)
    if (!p) continue
    const { mill: b } = millPlots(p)
    const { forest, stock } = plantings(p)
    const marker = new Batch(true),
      ink = new Batch()
    nameBoards(marker, p, ink)
    report.towns++
    for (let s of [-1, 1]) {
      const t = townGate(p, s)
      for (let u = -2.261; u < 2.3; u += 0.111) {
        const { x, z } = point(t, u, 0)
        depth = min(depth, ground(x, z))
        assert(!millBuilding(x, z, 1.39))
        assert(abs(z - p.z) > 5.96)
        assert(forest.every(([a, b, h]) => hypot(a - x, b - z) > h * 0.17))
        assert(stock.every((v) => hypot(v.x - x, v.z - z) > 1.5))
        report.placement++
      }
      report.gates++
    }
    if (!b) {
      bounds(marker.build())
      bounds(ink.build())
      continue
    }
    const g = elevator(b)
    mills.add(g.brand)
    report.sites++
    for (let level of [0, 1, 2]) {
      const bulk = new Batch(level === 2),
        yards = []
      const press = level === 2 ? ink : null
      bulk.overview = blockBook()
      raiseMill(bulk, b, level, yards, press)
      const geo = bulk.build()
      bulk.overview.finish(geo)
      assert(geo.userData.district.high === 4 && geo.userData.district.data.length === 4 * recordWidth)
      bounds(geo)
      let n = geo.index.count
      for (const [m] of yards) {
        bounds(m)
        n += m.index.count
      }
      if (press) n += press.i.length
      report.maximum = max(report.maximum, n / 3)
      if (level !== 2) continue
      const all = bulk.bounds.concat(...yards.map(([g]) => g.userData.bounds))
      const touch = (x, z, r) => all.some((q) => contact(q, x, z, r))
      for (let v = -11.92; v <= 12.34; v += 0.071) {
        const u = -g.side * 3.097
        const { x, z } = point(b, u, v)
        const y = ground(x, z) + 1.712
        assert(!millContact(b, x, y, z, 0.381))
        assert(!frontWall(x, y, z, 0.381))
        assert(!touch(x, z, 0.371))
        channel = min(channel, abs(u - g.hall.x) - g.hall.w * 0.5, abs(u - g.bins[0].x) - g.bins[0].r)
        report.aprons++
      }
      for (let part of g.parts) {
        const { x, z } = point(b, part.x, part.z)
        const y = ground(x, z) + 1.712
        assert.equal(frontAt(x, z), b)
        assert(minimumHeight(x, z) >= b.y + b.h + 24.88)
        assert(frontWall(x, y, z, 0.235))
        assert(frontWall(wrap(x), y, z, 0.235))
        assert(!frontWall(x, b.y + b.h + 6, z, 0.4))
        assert(touch(x, z, 0.1))
        report.hits++
        if (!part.r) continue
        for (let t = 0; t < 6.28; t += 0.02) {
          for (let [radius, inside] of [
            [part.r - 0.07, true],
            [part.r + 0.621, false],
          ]) {
            const at = point(b, part.x + radius * cos(t), part.z + radius * sin(t))
            assert.equal(millContact(b, at.x, y, at.z, 0.167), inside)
            assert.equal(frontWall(at.x, y, at.z, 0.167), inside)
            report.bores++
          }
        }
      }
      for (let dir of [-1, 1]) {
        const stairs = stairProfile(b, dir)
        const start = stairs.edge + dir * (stairs.run + 0.47)
        const n = Math.ceil((stairs.run + 1.14) / 0.053)
        let before
        for (let j = 0; j <= n; j++) {
          const v = start - (dir * (stairs.run + 1.14) * j) / n
          const at = point(b, stairs.x, v)
          let y = ground(at.x, at.z)
          for (let box of all) {
            const top = box[1] + box[4]
            if (top > y && top < y + 1.4 && contact(box, at.x, at.z, 0.2)) y = top
          }
          if (before) {
            assert(abs(before - y) < 0.291, [i, p.j, dir, j, stairs.n, stairs.rise, before - y])
            for (let box of all)
              if (
                before + 1.71 > box[1] - box[4] &&
                before + 0.74 < box[1] + box[4] &&
                contact(box, at.x, at.z, 0.29)
              )
                throw Error([i, p.j, dir, j, stairs.n, stairs.rise, before - y, box])
          }
          report.steps = (report.steps || 0) + 1
          before = y
          if (j === n) assert(abs(y - b.y - 0.626) < 0.015, [i, p.j, dir, y, b.y])
        }
      }
      const a = g.hall.x + 5.17
      const { x, z } = point(b, a, 12.141)
      const y = ground(x, z)
      const fall = b.y + 0.626 - y
      step = max(step, fall)
      door = min(door, fall)
      report.door++
    }
    bounds(marker.build())
    for (let n = 0; n < ink.st.length; n += 2) {
      const u = ink.st[n],
        v = ink.st[n + 1],
        style = ink.c[2 * n + 3]
      if (style < 2.6) assert(u > 0.001 && u < 0.999 && v > 0.001 && v < 0.999)
      report.uv++
    }
    bounds(ink.build())
  }
console.log(report, { depth, channel, step, door, names: names.size, brands: mills.size })
assert(mills.size === labels.length)
assert(report.towns > 580 && report.sites > 410 && report.maximum < 21600)
assert(depth > 4.77 && channel > 1.23)
