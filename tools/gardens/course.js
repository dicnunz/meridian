// Offline job. Make a cyclic timetable with a gap between shoulders on
// intersecting walks. Store only corners and departure times in the game.
import { pavementCity } from '../footways/setup.js'
import { sample, journey, dayCycle, frameHz, unpackPath } from '../../src/borough/gardens/promenade.js'
import { rng } from '../../src/land.js'
import { plotLanes, shoppers } from './ramblers.js'
import { writeFileSync } from 'node:fs'
const { abs, min, max, sqrt, floor, round, ceil, cos, sin, hypot, PI } = Math
const save = (row) =>
  row.map(([x, z, a, d, k]) =>
    a === undefined
      ? [round(x * 100), round(z * 100)]
      : [round(x * 100), round(z * 100), round(a * 1000), round(d * 10), k],
  )
const divisors = []
for (let j = 1; j <= 96; j++) if (dayCycle % j === 0) divisors.push(j)
export function choose(row) {
  const positions = save(row.points)
  const seconds = journey(row.points).duration
  if (!Number.isFinite(seconds) || seconds < 6) throw Error('Impossible time ' + seconds)
  const actual = dayCycle / seconds / frameHz
  let n = divisors.reduce((best, b) => (abs(b - actual) < abs(best - actual) ? b : best))
  return [positions, n, row.kind]
}
function inspect(course, p, entry, log) {
  const { get, solid } = course
  const path = unpackPath(entry)
  for (let section of path.sections) for (let e of section.elements) if (e.r && abs(1 / e.r) > 1.626) return
  const n = dayCycle / entry[1]
  const xs = new Float64Array(n),
    zs = new Float64Array(n)
  let widest = true,
    room = true
  let left = 1e6,
    top = 1e6,
    right = -1e6,
    bottom = -1e6
  const m = {}
  for (let j = 0; j < n; j++) {
    sample(path, j / frameHz, m)
    const { x, z } = m
    left = min(left, x)
    right = max(right, x)
    top = min(top, z)
    bottom = max(bottom, z)
    xs[j] = x
    zs[j] = z
    const X = p.x + x,
      Z = p.z + z
    const y = get(X, Z) + 1.549
    if (m.speed > 1.794 || !Number.isFinite(x + z + m.a)) {
      if (log) console.log('unrealistic', m)
      return
    }
    if (abs(m.curve) > 1.626 || solid.hit(X, y, Z, 0.478)) {
      if (log)
        console.log(
          'conflict',
          x.toFixed(2),
          z.toFixed(2),
          m.curve.toFixed(2),
          'vs',
          solid
            .hit(X, y, Z, 0.478)
            ?.slice(0, 6)
            .map((k) => +(+k).toFixed(2))
            .join(),
        )
      return
    }
    if (widest && (abs(m.curve) > 0.496 || solid.hit(X, y, Z, 1.16))) widest = false
    if (room && (abs(m.curve) > 1.359 || solid.hit(X, y, Z, 1.009))) room = false
  }
  return { xs, zs, left, right, top, bottom, n, path, widest, room }
}
const broad = (a, b, r = 2.82) =>
  a.left <= b.right + r && b.left <= a.right + r && a.top <= b.bottom + r && b.top <= a.bottom + r
function apart(row, other, start, both) {
  const near = other.row
  const q0 = row.n,
    q1 = near.n
  const r = 0.936 + ((both ? 1 : 0) + (other.duo ? 1 : 0)) * 0.498
  const a = row.xs,
    b = row.zs
  const c = near.xs,
    d = near.zs
  let i = start,
    j = other.start
  const minD = r * r
  for (let u = 0; u < dayCycle; u++) {
    const dx = a[i] - c[j],
      dz = b[i] - d[j]
    if (dx * dx + dz * dz < minD) return false
    if (++i === q0) i = 0
    if (++j === q1) j = 0
    if (i === start && j === other.start) break
  }
  return true
}
function make(site, p, verbose) {
  const rand = rng(17418 + p.id * 21361)
  const market = shoppers(site, p)
  const proposals = [...market, ...plotLanes(site, p)]
  const journeys = []
  let rejected = 0
  for (let row of proposals) {
    const entry = choose(row)
    const route = inspect(site, p, entry, verbose && row.kind)
    if (!route) {
      rejected++
      continue
    }
    entry.push([])
    const span = route.n / frameHz
    const rate =
      row.kind === 1
        ? 17.81
        : row.kind === 2
          ? 14.58
          : p.id === 50 || p.id === 89
            ? 16.14
            : [86, 87, 90, 23, 73, 106].includes(p.id)
              ? 19.831
              : 27.183
    const count = max(1, round(span / rate))
    journeys.push({ ...row, entry, route, span, count, next: 0, fail: 0, first: rand() })
  }
  // Give each walk a first guest before trying to fill spare capacity.
  journeys.sort(
    (a, b) =>
      (b.kind === 1) - (a.kind === 1) ||
      b.kind - a.kind ||
      (b.firstSight || 0) - (a.firstSight || 0) ||
      (b.closed || 0) - (a.closed || 0) ||
      b.span - a.span,
  )
  const guests = []
  const assigned = (j) => j.entry[3].length
  const capacity = [50, 89].includes(p.id)
    ? 60
    : [87, 90, 86, 106].includes(p.id)
      ? 42
      : min(68, ceil(sqrt(p.area) * 0.39))
  let heads = 0
  for (let round = 0; round < 38; round++) {
    let pending = false
    for (let j of journeys) {
      if (heads >= capacity) break
      if (assigned(j) >= j.count || j.fail > 1) continue
      pending = true
      let duo = j.couples && j.route.room && rand() < (j.route.widest ? 0.489 : 0.338)
      const priority = assigned(j) / j.count
      const offset = j.first + priority
      const enemies = guests.filter((q) => broad(j.route, q.row))
      const passes = j.kind === 1 ? 33 : 21
      let entered = false
      for (let k = 0; k < passes; k++) {
        if (k > passes * 0.58) duo = false
        const deviation = k === 0 ? 0.047 : k < 4 ? 0.319 : k < 9 ? 0.695 : j.count
        const phase = 1 + offset + ((rand() - 0.5) * deviation) / j.count
        const start = floor(phase * j.route.n) % j.route.n
        if (!enemies.every((q) => apart(j.route, q, start, duo))) continue
        guests.push({ row: j.route, start, duo })
        j.entry[3].push(duo ? -1 - start : start)
        heads += 1 + Number(duo)
        entered = true
        break
      }
      if (!entered) j.fail++
    }
    if (!pending || heads >= capacity) break
  }
  if (verbose)
    for (let { kind, entry, route, count } of journeys.filter((j) => j.kind))
      console.log(p.id, 'kind', kind, entry[1], Math.round(route.path.period), entry[3].length, '/', count)
  const kept = journeys.filter((j) => assigned(j))
  const all = kept.map((j) => j.entry)
  const shopping = kept.filter((j) => j.kind === 1).reduce((a, j) => a + assigned(j), 0)
  console.log(
    p.id,
    kept.length + ' of ' + proposals.length,
    'unsafe ' + rejected,
    'actors ' + heads,
    'pairs ' + (heads - guests.length),
    'buying ' + shopping,
  )
  return { heads, all, shopping, pairs: heads - guests.length }
}
const city = pavementCity(process.argv[2], process.env.MERIDIAN_CACHE || null)
const groups = []
let paths = 0,
  heads = 0,
  shopping = 0,
  pairs = 0
for (let { p } of city.parks.plots) {
  if (process.argv.length > 4 && !process.argv.slice(4).includes(String(p.id))) continue
  const g = make(city, p, true)
  groups.push([p.id, g.all])
  paths += g.all.length
  heads += g.heads
  shopping += g.shopping
  pairs += g.pairs
}
console.log({ paths, heads, shopping, pairs })
writeFileSync(process.argv[3], JSON.stringify(groups) + '\n')
