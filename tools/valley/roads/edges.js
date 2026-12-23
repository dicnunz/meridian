// Survey every potentially occupied 128 m tile over one turn of the
// cylinder. Check the stream, collider and utility lines together.
import assert from 'node:assert/strict'
import { surveyImage } from '../../encode.js'
import { C, ground, roadGap, setHeightMap, wrap } from '../../../src/land.js'
import { metre } from '../../../src/roads/chain.js'
import { streets } from '../../../src/roads/state.js'
import { roadsideAt, roadsideBarrier, fenceSize as N } from '../../../src/fences.js'
import { roadside } from '../../../src/roads/furniture.js'
import { traceMotorways } from '../../../src/parkway/corridors.js'
import { motorSurvey } from '../../../src/parkway/foundations.js'
import { rightOfWay } from '../../../src/parkway/rightOfWay.js'
import { swaths } from '../../../src/parkway/swath.js'
import { sitPiers } from '../../../src/parkway/piers.js'
const { floor, ceil, sqrt, round, min, max, abs } = Math
const strict = process.argv.includes('--strict')
const stride = Number(process.argv[2]) || 1
setHeightMap(surveyImage().rgba)
const net = streets()
const ramps = motorSurvey(traceMotorways())
swaths(ramps)
sitPiers(ramps.columns)
rightOfWay(ramps)
const tiles = new Set()
for (const e of net.edges) {
  if (!e.f.fine && e.id % stride) continue
  const n = ceil(e.length / 43)
  for (let i = 0; i <= n; i++) {
    const p = metre(e, (e.length * i) / n)
    const x = wrap(p.x)
    for (let a = floor((x - 34) / N); a <= floor((x + 34) / N); a++)
      for (let b = floor((p.z - 34) / N); b <= floor((p.z + 34) / N); b++) tiles.add(a + b * 4096)
  }
}
console.log(tiles.size, 'survey tiles')
const count = {
  land: 0,
  panels: 0,
  rails: 0,
  poles: 0,
  cables: 0,
  arrows: 0,
  markers: 0,
  lights: 0,
  signs: 0,
  farSide: 0,
  warnings: 0,
  joints: 0,
  seams: 0,
  faces: 0,
  probes: 0,
}
const keys = [null, 'panels', 'rails', 'poles', 'arrows', 'markers', 'lights', 'signs', 'farSide']
const tests = {},
  stats = { nearest: 1e3, maxLift: 0, wireClear: 100, longest: 0, worst: 0 }
const check = (k, q, value) => {
  tests[k] ??= { n: 0, sample: [] }
  const cases = tests[k]
  cases.n++
  if (cases.sample.length < 4)
    cases.sample.push([q.kind, q.side, round(q.a.x * 1000) / 1000, round(q.a.z * 1000) / 1000, value])
}
const eligible = (q, p) => q?.kind === p.kind && q.side === p.side
const there = (a) => roadsideAt(floor(a.x / N), floor(a.z / N))
const near = (p, q) => abs(q.x - p.x) < 0.001 && abs(p.z - q.z) < 0.001
const time = performance.now()
const delays = []
for (let id of [...tiles].sort((a, b) => a - b)) {
  const j = round(id / 4096),
    i = id - j * 4096
  const start = performance.now()
  const list = roadsideAt(i, j)
  delays.push(performance.now() - start)
  if (!list.length) continue
  const seen = new Set()
  count.land++
  if (count.land % 127 === 1 || count.land < 12) {
    const shape = roadside(N * i, N * j)
    const { attributes, index } = shape
    for (const a of Object.values(attributes)) assert(a.array.every((v) => Number.isFinite(v)))
    count.faces += index.count / 3
    stats.worst = max(stats.worst, index.count / 3)
    shape.dispose()
  }
  if (count.land % 4000 === 0) console.log(count.land, round((performance.now() - time) / 1000) + 's')
  for (const o of list) {
    const { a, b, kind, side, r, rr } = o
    assert(a.x >= N * i && a.x < N * (i + 1) && a.z >= N * j && a.z < N * (j + 1))
    if (abs(a.x) > 0.5 * C) continue
    count[keys[kind]]++
    if (o.branches) count.warnings++
    const key = [round(a.x * 1e3), round(a.z * 1e3)].join('.')
    if (seen.has(key)) check('duplicate', o, key)
    seen.add(key)
    if (rr) {
      stats.longest = max(stats.longest, sqrt(rr))
      const forward = there(b).find((t) => eligible(o, t) && near(t.a, b))
      if (forward ? !forward.rr || forward.begin || o.finish : !o.finish) check('joint', o, !!forward)
      if (!o.finish) count.joints++
    }
    if (o.next) {
      count.cables++
      const p = o.next
      if (!there(p).some((t) => eligible(o, t) && near(t.a, p))) check('orphan', o, 0)
      for (let k = 0; k <= 8; k++) {
        const t = k / 8
        const x = a.x + t * (p.x - a.x),
          z = a.z + t * (p.z - a.z)
        const h = a.y + t * (p.y - a.y) + 9.01 - 5.1 * t * (1 - t) - ground(x, z)
        if (h < 5.6) check('sag', o, h)
        stats.wireClear = min(stats.wireClear, h)
      }
    }
    for (let t of rr ? [0, 0.5, 1] : [0]) {
      const x = a.x + (b.x - a.x) * t,
        z = a.z + (b.z - a.z) * t,
        y = a.y + (b.y - a.y) * t
      const clear = roadGap(x, z) - r
      if (clear < 4.92) check('encroach', o, clear)
      stats.nearest = min(stats.nearest, clear)
      const lift = abs(y - ground(x, z))
      if (lift > 0.41) check('float', o, lift)
      stats.maxLift = max(stats.maxLift, lift)
      if (!roadsideBarrier(x, y + 1.33, z, 0.204)) check('missed', o, [t, y, clear])
      count.probes++
    }
    if (abs(a.x) > 0.5 * C - 226) {
      const x = a.x - Math.sign(a.x) * C
      const match = there({ x, z: a.z }).find((t) => eligible(t, o) && near(t.a, { x, z: a.z }))
      if (!match || abs(match.a.y - a.y) > 0.0011 || match.begin !== o.begin || match.finish !== o.finish)
        check('seam', o, match?.kind)
      count.seams++
    }
  }
}
delays.sort((a, b) => a - b)
const quantiles = [0.5, 0.9, 0.99, 0.999, 1].map((x) => +delays[floor((delays.length - 1) * x)].toFixed(4))
console.log({ count, stats, quantiles, seconds: (performance.now() - time) / 1e3 })
console.log(JSON.stringify(tests, null, 0))
if (strict) assert(!Object.keys(tests).length)
