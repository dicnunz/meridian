// Compare residency at actual player positions. Separate the increment
// from secondary entrances from general street growth and from the
// tiled workshop's wide preload horizon. No GPU timings in this test.
import { registerHooks } from 'node:module'
import { setHeightMap } from '../../../src/land.js'
import { surveyImage } from '../../encode.js'
import { search, streetKey } from '../../../src/counties/scan.js'
import { dressTile } from '../../../src/counties/dress.js'
import { loadCargo } from '../../../src/cargo.js'
import { readFileSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const hook = registerHooks({
  load(url, context, next) {
    const spec = next(url, context)
    if (!url.endsWith('/counties/dress.js?without-yard')) return spec
    const before = spec.source.toString()
    const source = before.replace(/\brear\(B, site, village, edge, detail\)/, '')
    assert.notEqual(source, before)
    return { ...spec, source }
  },
})
const first = await import('../../../src/counties/dress.js?without-yard')
hook.deregister()
setHeightMap(surveyImage().rgba)
const list = JSON.parse(readFileSync('qa/lab/stepIns.json')).waypoints
const eye = [
  ['primary', 39871.43, -11000.083],
  ['junction', 20260.414, -45309.72],
  ['high street', -10729.68, -12533.19],
]
for (const k of ['mill', 'ribbon', 'county']) {
  const views = list.filter((b) => b.kind === k)
  for (const n of [0, 0.48, 0.96]) {
    if (!views.length) continue
    const { x, z } = views[Math.floor(n * views.length)].at
    eye.push([k + ' ' + Math.floor(n * 100), x, z])
  }
}
const seen = new Map(),
  report = []
for (const [place, x, z] of eye) {
  const wanted = search(streetKey({ x, z }, 1))
  const all = [{}, {}, {}]
  for (const tile of wanted) {
    const { id, i, j, a, b, level } = tile
    if (!seen.has(id)) {
      const pair = []
      let sequence = [first.dressTile, dressTile]
      if (seen.size % 2) sequence.reverse()
      for (const run of sequence) {
        const t0 = performance.now()
        const parts = run(i, j, a, b, level)
        const parcel = loadCargo(parts)
        const t = performance.now() - t0
        let quads = 0,
          walls = 0
        for (const [g] of parts)
          if (g) {
            quads += g.index.count / 6
            walls += g.userData.bounds?.length || 0
          }
        pair.push({ quads, walls, msec: t, bytes: parcel.bytes })
      }
      if (seen.size % 2) pair.reverse()
      seen.set(id, pair)
    }
    const sums = all[level],
      pair = seen.get(id)
    for (let k = 0; k < 2; k++) {
      for (const [key, v] of Object.entries(pair[k])) {
        for (const acc of [sums, all[2]]) {
          const field = k ? 'now_' + key : 'prev_' + key
          acc[field] = (acc[field] || 0) + v
        }
      }
    }
  }
  const total = all[2]
  const fmt = (n) => +(n / 1e6).toFixed(2)
  const res = {
    place,
    tiles: wanted.length,
    MB: fmt(total.now_bytes),
    extra: fmt(total.now_bytes - total.prev_bytes),
    coarse: fmt(all[0].now_bytes - all[0].prev_bytes),
    fine: fmt(all[1].now_bytes - all[1].prev_bytes),
    extraQuads: total.now_quads - total.prev_quads,
    superstructure: total.now_walls - total.prev_walls,
  }
  report.push({ res, x, z, all })
  console.log(place, res.MB, res.extra)
}
console.table(report.map(({ res }) => res))
writeFileSync('qa/lab/yardCost.json', JSON.stringify({ report, tiles: Object.fromEntries(seen) }))
