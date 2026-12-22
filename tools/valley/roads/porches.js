// Cost of a full pavement load as well as camera culling. Walk a set
// of fully overlapping dry-goods, flatiron, arcade and tower districts.
// This is a CPU/workshop benchmark. It doesn't report a frame rate.
import { dressTile, tileWidth } from '../../../src/counties/dress.js'
import { setHeightMap } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { streets } from '../../../src/roads/state.js'
import { sections } from '../../../src/cluster.js'
import { loadCargo, unloadCargo } from '../../../src/cargo.js'
import { writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'
const { max, min, hypot, abs, round, floor, ceil } = Math
const now = () => performance.now()
const run = (tag = 'baseline', n = 4) => {
  setHeightMap(surveyImage().rgba)
  streets()
  const sites = [
    [-3, 21],
    [9, -21],
    [-16, -5],
    [-2, 5],
    [-5, 7],
    [17, -14],
  ]
  const cases = []
  const district = []
  const views = []
  let fill = 0,
    ct = 0,
    bytes = 0
  for (const [i, j] of sites.slice(0, n)) {
    const d = []
    const t0 = now()
    for (let a = -5; a <= 4; a++)
      for (let b = -5; b <= 4; b++) {
        const t = now()
        const parts = dressTile(i, j, a, b, 1)
        const built = now()
        if (!parts.length) continue
        const raw = loadCargo(parts)
        const end = now()
        const restored = unloadCargo(raw.shipment)
        const spans = restored.map(([g]) => sections(g, 3.9))
        const g = restored[0][0],
          profile = g.attributes.facet.array
        let goods = 0
        for (let h = 3; h < profile.length; h += 16) goods += Number(profile[h] === 243)
        const row = {
          i,
          j,
          a,
          b,
          bytes: raw.bytes,
          faces: g.index.count / 6,
          goods,
          groups: spans[0].length,
          assemble: built - t,
          load: end - built,
          cull: now() - end,
        }
        assert(Number.isInteger(row.faces) && profile.length === row.faces * 16)
        fill += row.goods
        ct += row.faces
        bytes += row.bytes
        d.push(row)
        cases.push(row)
      }
    for (let x = -5; x <= 5; x++)
      for (let z = -5; z <= 5; z++) {
        const local = d.filter(
          (c) =>
            hypot(max(0, abs(x * 0.5 - c.a - 0.5) - 0.5), max(0, abs(z * 0.5 - c.b - 0.5) - 0.5)) <=
            122 / tileWidth,
        )
        const v = { i, j, x, z, count: local.length }
        for (let f of ['bytes', 'faces', 'goods', 'groups', 'assemble', 'load', 'cull'])
          v[f] = local.reduce((a, b) => a + b[f], 0)
        views.push(v)
      }
    console.log(i, j, d.length + ' tiles', round(now() - t0) + 'ms')
    district.push({ i, j, total: now() - t0 })
  }
  const pct = (items, k) => {
    const s = items.map((r) => r[k]).sort((a, b) => a - b)
    const r = {}
    for (let f of [0, 0.5, 0.9, 0.99, 1]) r['p' + round(f * 100)] = +s[floor(f * (s.length - 1))].toFixed(3)
    return r
  }
  const profile = (a) =>
    Object.fromEntries(
      ['bytes', 'faces', 'goods', 'groups', 'assemble', 'load', 'cull'].map((k) => [k, pct(a, k)]),
    )
  const tiles = profile(cases),
    resident = profile(views)
  const summary = { fill, ct, bytes, district }
  console.log('Workshop', summary)
  console.table(tiles)
  console.table(resident)
  writeFileSync('qa/lab/dress-' + tag + '.json', JSON.stringify({ summary, tiles, resident, cases, views }))
}
run(process.argv[2], Number(process.argv[3] || 4))
