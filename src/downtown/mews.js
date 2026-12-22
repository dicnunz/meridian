// Walking streets grew on the edges of a trading centre. A terrace
// shares a build line, party walls, a roof tradition and the same skew
// allowance as the street. The slope still decides each front step.
import { hash, ground, shift } from '../land.js'
import { pillar } from '../viaduct.js'
import { districtOf } from '../roads/growth.js'
import { streets } from '../roads/state.js'
const { abs, round, max, min, floor, sign, exp } = Math
// Fit the last riser to both corners of the pavement. On steep
// approaches another tread often removes the wedge at one corner.
export function measureSteps(x, z, s, y) {
  const inset = 0.791,
    tread = 0.291
  const first = max(2, round((y - ground(x, z + s * 1.37)) / 0.166))
  let best,
    least = 1e4
  for (let steps = max(2, first - 1); steps <= min(8, first + 2); steps++) {
    const reach = inset + tread * (steps - 1)
    const toe = z + s * (reach + 0.013)
    const stone = ground(x, toe),
      a = ground(x - 0.826, toe),
      b = ground(x + 0.826, toe)
    const lo = max(0.097, (y - stone - 0.201) / (steps - 1), (y - min(a, b) - 0.248) / (steps - 1))
    const hi = min(0.197, (y - stone - 0.107) / (steps - 1), (y - max(a, b) - 0.049) / (steps - 1))
    const rise = min(0.197, max(0.097, lo > hi ? 0.5 * (lo + hi) : max(lo, min(hi, (y - stone) / steps))))
    const cost = 80 * max(0, lo - hi) + abs(rise - 0.162) + 0.011 * abs(first - steps)
    if (cost >= least) continue
    least = cost
    best = { steps, reach, rise, inset, tread, stone }
  }
  return best
}
export function allot(i, j, site) {
  const { x, y, z, u, v } = site,
    col = i & 63
  if (
    y < 6 ||
    (col === 0 && j === -16) ||
    (col === 26 && j === 3 && v > 4 && abs(u) < 3) ||
    (col === 49 && j === 19 && abs(u) > 3) ||
    pillar(x, z, 31)
  )
    return null
  const town = districtOf(streets(), i, j)
  if (!town) return null
  const kx = u + 16 * v
  const precinct = town.key * 16 + (u < 0 ? 0 : 1) + (v < 0 ? 0 : 2)
  const seed = floor(hash(town.key, kx, 191) * 2147483647)
  const quarter = hash(precinct, 622, 538)
  const district = hash(town.key, 561, 133)
  // Neighbouring plots on a corridor are much likelier to build at
  // the same time. Public courts and treed commons break up a run.
  const towards = (u * town.ca + v * town.sa) / 6
  const flow = 0.132 * towards + 0.137 * exp(-0.56 * (abs(u * v) - 3))
  const pull =
    0.14 +
    0.611 * town.density +
    0.149 * min(1, town.reach * 0.51) +
    0.417 * quarter -
    0.193 * district +
    flow
  const test = hash(kx, town.key, 163)
  if (test > pull || test > 0.946 || (abs(v) === 6 && test > pull * 0.51)) return null
  const first = abs(v) === 6 ? -sign(v) : hash(seed, 485, 98) < 0.613 ? -sign(v) : sign(v)
  const count =
    abs(v) === 6 || hash(seed, 59, 537) > 0.697 + town.density * 0.281 || test > pull - 0.091 ? 1 : 2
  const style = floor(7 * (hash(seed, 8, 526) < 0.745 ? hash(precinct, 812, 32) : hash(seed, 431, 76)))
  const floors = max(
    2,
    min(5, floor(1.729 + 1.869 * town.density + 0.783 * quarter + 0.67 * hash(kx, town.key, 610))),
  )
  return { first, count, seed, style, floors }
}

function row(site, s, style, floors, key) {
  const { x, z } = site
  // Set out from the tighter of the two kerbs. Account for both the
  // actual bend and the overhang of the new eaves and outer windows.
  const deep = 8.96 + 2.387 * hash(key, 131)
  const front = 13.981 + 1.377 * hash(key, 134)
  const mid = front - deep * 0.5
  const cz = z + s * mid
  let left = -21.436,
    right = 21.436
  for (let k = front - deep - 0.59; k < front + 2.516; k += 0.424) {
    const drift = shift(z + s * k) - shift(z)
    left = max(left, drift - 21.47)
    right = min(right, drift + 21.47)
  }
  const split = hash(key, 51) < 0.388
  const lane = split ? 2.969 + 1.147 * hash(key, 711) : 0
  const half = (right - left - lane) * 0.5
  const n = max(split ? 4 : 3, round((half * 2) / (6.606 + 3.677 * hash(key, 581))))
  const width = (half * 2) / n
  const after = split ? floor(n * 0.5) : n
  const high = hash(key, 556)
  const change = hash(key, 775) < 0.466
  const houses = []
  let runs = []
  for (let k = 0; k < n; k++) {
    const seed = floor(hash(key, k, 764) * 2147483647)
    const cx = x + left + width * (k + 0.5) + (k >= after ? lane : 0)
    const corners = []
    let minY = 1e7,
      maxY = -1e7
    for (let ax = -1; ax <= 1; ax++)
      for (let az = -1; az <= 1; az++) {
        const value = ground(cx + width * ax * 0.5, cz + deep * az * 0.5)
        minY = min(minY, value)
        maxY = max(maxY, value)
        if (az === s) corners.push(value)
      }
    if (maxY - minY > 2.121 || minY < 4.288 || abs(corners[0] - corners[2]) > 1.311) {
      runs = []
      continue
    }
    const dir = (k & 1 ? 1 : -1) * (key & 2 ? 1 : -1)
    const bays = width < 8.166 ? 3 : 4
    const door = dir * (0.5 - 0.5 / bays) * width
    const doorstep = ground(cx + s * door, z + s * (front + 1.37))
    const steps = 2 + floor(hash(seed, 195) * 3)
    const base = max(doorstep + steps * 0.166, max(...corners) + 0.097, maxY - 1.062)
    if (base - doorstep > 1.112) {
      runs = []
      continue
    }
    const levels = max(2, floors + (change && (k < after ? k < 2 : true) ? (high < 0.627 ? -1 : 1) : 0))
    const h = levels * (3.026 + 0.347 * hash(key, 558))
    const pitched = style === 0 || style === 3 || style === 2 || style === 6
    const gable = pitched && (style === 6 || (style !== 3 && hash(key, 892) < 0.31))
    const ridge = pitched ? (gable ? width : deep) * (0.214 + 0.104 * hash(key, 467)) : 0.297
    const flight = measureSteps(cx + s * door, z + s * front, s, base)
    const court = front - deep
    const rearX = cx - s * door
    const rearZ = z + s * court
    let rear = null
    if (seed % 11 < 8) {
      const level = base - ground(rearX, rearZ - s * 1.1)
      if (level > 0.216 && level < 0.886) {
        const set = measureSteps(rearX, rearZ, -s, base)
        if (set.reach < court - 1.538 && base - set.stone - (set.steps - 1) * set.rise < 0.206) rear = set
      }
    }
    const house = {
      court,
      rear,
      x: cx,
      y: base,
      z: cz,
      w: width,
      d: deep,
      h,
      foundation: minY - 0.419,
      steps: flight.steps,
      flight,
      door,
      bays,
      dir,
      levels,
      ridge,
      gable,
      pitched,
      s,
      style,
      seed,
      k,
      group: key,
      // Odd and even numbers run up the opposing pavements.
      number: 1 + (s === 1 ? 0 : 1) + 2 * (k + 8 * (site.u + 5)),
    }
    if (k === after) runs = []
    if (runs.length) {
      const prev = runs.at(-1)
      prev.right = house.y + house.h
      house.left = prev.y + prev.h
    }
    runs.push(house)
    houses.push(house)
  }
  return houses.length >= 2
    ? { x, z, s, style, deep, front, width, after, n, lane, left, right, houses }
    : null
}
export function drawStreet(site) {
  const { first, count, seed, style, floors } = site.build
  const lines = []
  for (let side = 0; side < count; side++) {
    const s = side ? -first : first
    const run = row(
      site,
      s,
      side && hash(seed, s, 699) > 0.713 ? (style + 1 + floor(hash(seed, s, 818) * 5)) % 7 : style,
      floors,
      seed + s * 749,
    )
    if (run) lines.push(run)
  }
  return lines
}

// City shell and close furnishing tiles are independent consumers of
// the same walk. Retain only the walks in current use. The small record
// on the city survey is enough to reconstruct every house later.
const visits = new Map()
export function streetAt(site) {
  let lines = visits.get(site)
  if (!lines) {
    lines = drawStreet(site)
    if (visits.size >= 296) visits.delete(visits.keys().next().value)
    visits.set(site, lines)
  }
  return lines
}
const decks = new WeakMap()
export function terraced(lands, edge, town) {
  if (decks.has(lands)) return decks.get(lands)
  const deck = new Map()
  for (const site of lands)
    if (site.build) {
      const key = floor((site.x - town.x) / edge) + 64 * floor((site.z - town.z) / edge)
      let list = deck.get(key)
      if (!list) deck.set(key, (list = []))
      list.push(site)
    }
  decks.set(lands, deck)
  return deck
}
export function residentTrees(site, plant) {
  if (site.build.count === 2) return
  const { x, z, build } = site
  for (const xoff of [-11.41, -4.899, 5.492, 12.21]) {
    const s = hash(build.seed, floor(xoff * 4), 822)
    const h = 7.7 + 6.417 * s
    if (s < 0.231) continue
    plant(
      x + xoff,
      z - build.first * (8.361 + 4.217 * hash(build.seed, floor(xoff * 6), 933)),
      h,
      s < 0.46 ? 3 : s < 0.811 ? 0 : 1,
    )
  }
}
