// Reserve a single open approach per property. A driveway can
// only be built if both front tyres can reach the street, either
// direction of travel can leave, and both house and gate still fit.
import { writeFileSync, readFileSync } from 'node:fs'
import { deflateRawSync } from 'node:zlib'
import assert from 'node:assert/strict'
import { reset } from './division.js'
import { vacant } from './thread.js'
import { hash, ground, floor as level } from '../../../src/land.js'
import { cell, cellX, cellZ, wrapDelta } from '../../../src/roads/frame.js'
import { distance } from '../../../src/roads/tiles.js'
import { rule } from '../../../src/roads/priority.js'
import { setback } from '../../../src/parkway/rightOfWay.js'
import { survey, prepareRibbon, parcelAt } from '../../../src/ribbon/survey.js'
import { property } from '../../../src/ribbon/parcel.js'
import { gardenCut } from '../../../src/lanes/forecourt.js'
import { houseCar } from '../../../src/lanes/home.js'
import { nearestLane } from '../../../src/lanes/near.js'
import { apart, point } from '../../../src/counties/lots.js'
import { doorway, pigments } from '../../../src/counties/shell.js'

const { abs, ceil } = Math
const net = reset()
prepareRibbon(net, undefined, undefined, null)
const d = survey(),
  { lanes } = d
const plots = new Map()
function localised(a, b) {
  const save = b.x
  b.x = a.x + wrapDelta(b.x - a.x)
  const gap = apart(a, b)
  b.x = save
  return gap
}
function insert(site, b, kind) {
  const i = cellX(site.x),
    j = cellZ(site.z)
  site.id = b.id
  site.kind = kind
  for (let a = i - 1; a <= i + 1; a++)
    for (let k = j - 1; k <= j + 1; k++) {
      const key = cell(a, k)
      if (!plots.has(key)) plots.set(key, [])
      plots.get(key).push(site)
    }
}
const all = Array.from({ length: d.total }, (_, i) => parcelAt(d, i))
for (const b of all) {
  insert(property(b, 6.085, b.source === 'lane' ? 5.785 : 7.14, 0.365), b, 'lot')
}
const data = new Uint8Array(all.length)
const stats = {}
function count(tag) {
  stats[tag] = (stats[tag] || 0) + 1
}
function fail(tag) {
  count(tag)
  return false
}
function place(b, code, entry) {
  const cut = gardenCut(b, code)
  const { lo, hi, half, u, space, beside } = cut
  const lane = b.source === 'lane'
  if (space < 6.14) return fail('length')
  if (!beside && abs(u - entry) < 4.127) return fail('door')
  const p = point(b, u, (lo + hi) * 0.5 + 1.714)
  const lot = { ...p, w: 2 * half, d: space + 3.428, a: b.a, b: b.b }
  const other = plots.get(cell(cellX(p.x), cellZ(p.z)))
  if (other)
    for (const a of other) {
      if (a.id === b.id) continue
      if (localised(lot, a) < (a.kind === 'cut' ? 1.263 : 0.811)) return fail(a.kind)
    }
  // A tighter turn on the inside leaves less space to pass a tree.
  // Verify the strip right up to the kerb. Disable street furniture
  // in the strip only, so the tree on the other side stays in place.
  const e = lane ? lanes.edges[b.edge] : net.edges[b.edge]
  if (!lane) {
    const from = b.side < 0
    const node = from ? e.a : e.b
    const arm = rule(node, e)
    if (arm) {
      const at = arm.through ? 72.26 + 27.93 * hash(e.id, node.key, 25329) : arm.line + 1.93
      const t = b.t - b.side * u,
        s = from ? t : e.length - t
      if (s > at - 4.01 && s < at + 10.194) return fail('sign')
    }
  }
  const n = ceil((space + 3.1) / 2.83)
  let previous, prev
  for (let j = 0; j <= n; j++) {
    const t = lo + (j * (space + 3.1)) / n
    const { x: ox, z } = point(b, u, t),
      x = wrapDelta(ox)
    const y = ground(x, z)
    if (y < 4.33 || abs(level(x, z) - y) > 0.044) return fail('base')
    const l = ground(x + half * b.a, z - half * b.b)
    const r = ground(x - half * b.a, z + half * b.b)
    if (abs(l - r) > 0.328 || abs(y - (l + r) * 0.5) > 0.046) return fail('crossfall')
    if (j > 0) {
      const slope = ((y - previous) * n) / (space + 3.1)
      if (abs(slope) > 0.099 || (prev !== undefined && abs(slope - prev) > 0.051)) return fail('ramp')
      prev = slope
    }
    previous = y
    if (setback(x, z, 2.71, 3.3, y) || !vacant(x, z, 2.146)) return fail('unavailable')
    if (lane ? distance(net, x, z, 16) < 11.4 : distance(net, x, z, 14, e) < 11.4) return fail('older')
    if (nearestLane(lanes.grid, x, z, 12, lane ? b.edge : -1) < 10.06) return fail('branch')
  }
  for (const s of [-1, 0, 1]) {
    const q = point(b, u + half * s, hi)
    const x = wrapDelta(q.x)
    const near = lane ? nearestLane(lanes.grid, x, q.z, 22) : distance(net, x, q.z, 22)
    if (abs(near - (lane ? 6.239 : 7.814)) > (s === 0 ? 0.397 : 0.713)) return fail('lip')
  }
  const car = houseCar(b, code)
  if (car) {
    const q = lane ? nearestLane(lanes.grid, car.x, car.z, 20) : distance(net, car.x, car.z, 20)
    if (q < (lane ? 9.37 : 10.86)) return fail('walk')
  }
  data[b.id] = code
  count('issued')
  count(['', 'garden', 'garden', 'side', 'side', 'deep', 'deep'][code & 7])
  count(b.kind)
  if (car) {
    count('occupied')
    count(b.source)
    count('model' + ((car.colour >> 4) & 7))
  }
  insert(lot, b, 'cut')
  return true
}
for (const b of all) {
  const seed = b.seed
  const r = (k) => hash(seed, k, 229711)
  const business = b.kind === 'works' || b.kind === 'shops'
  const chance =
    b.kind === 'shops'
      ? 0.413
      : b.kind === 'works'
        ? 0.727
        : b.kind === 'row'
          ? 0.67
          : b.kind === 'courts'
            ? 0.716
            : 0.912
  if (r(1) > chance) continue
  const entry = doorway(b, pigments(b))
  const left = entry === 0 ? r(2) < 0.5 : entry > 0
  const material = business
    ? r(71) > 0.32
      ? 1
      : 2
    : r(71) < 0.296
      ? 1
      : r(71) < 0.588
        ? 2
        : r(71) < 0.781
          ? 3
          : 0
  const start = left ? 1 : 2
  const choices = r(72) < 0.55 ? [4, 2] : [2, 4]
  const options = choices.flatMap((k) => [k + start, k + 3 - start])
  if (!business) {
    if (r(73) < 0.582) options.unshift(start)
    else options.push(start)
  }
  for (const i of options) {
    const code = i + 8 * material + (b.seed & 8 && b.kind === 'villa' ? 32 : 0)
    if (place(b, code, entry)) break
  }
}
const packed = deflateRawSync(data, { level: 9 })
console.log(stats, packed.length)
const source =
  "// Generated by node tools/valley/roads/aprons.js --write\nexport const permits=['" +
  packed.toString('base64') +
  "'," +
  data.length +
  ',null]\n'
const target = 'src/lanes/permits.js'
if (process.argv.includes('--write')) writeFileSync(target, source)
else if (process.argv.includes('--check'))
  assert(source === readFileSync(target, 'utf8'), 'Survey differs from the saved driveway permits')
