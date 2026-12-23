// Use the train's actual streamlined nose and tail offsets. Share one
// centreline and time for the arrivals, the viewing scope and the tracks.
import { conversation } from './valley/people/conversation.js'
import { C, R, mod, clamp } from './land.js'
import { headAt, trackSpeed, coachHeight, noseLength, tailLength } from './transit.js'
export const watchPoints = [-57, -25, 7, 39]
export const directionName = ['Eastbound', 'Westbound']
export const displayedSpeed = Math.round(trackSpeed * (1 - coachHeight / R) * 3.6)
export function passes(x, dir, t) {
  const signed = (headAt(x, dir, t) - x) * dir
  const left = mod(-signed - noseLength, C / 8)
  return { dir, signed, seconds: left / trackSpeed, passing: signed >= -noseLength && signed <= tailLength }
}
export function lookout(p) {
  if (!p.deck?.railside || p.lift || p.mode !== 'walk') return
  const d = p.deck
  return watchPoints.find((u) => Math.hypot(p.x - d.x - u, p.z - d.z - 51.464) < 2.99)
}
export function liveLine(p) {
  const s = p.scope
  if (!s?.rail) return
  const dir = s.index === 0 ? 1 : -1
  const far = passes(p.x, dir, p.now)
  const delta = (far.signed - 26) * dir
  const angle = delta / R,
    r = R - coachHeight
  const x = r * Math.sin(angle),
    z = p.deck.z + 110 + dir * 23 - p.z
  const y = coachHeight + 0.82 - p.y + r * (1 - Math.cos(angle))
  const distance = Math.hypot(x, z)
  let bearing = Math.atan2(-x, z) + Math.PI
  // While the nearest train changes, pan across the two tracks instead
  // of abruptly reversing the view. Pan only when both are kilometres away.
  const ratio = Math.abs(far.signed) / (C / 16)
  const u = clamp((ratio - 0.78) / 0.22)
  const turn = 1 - u * u * (3 - 2 * u)
  p.yaw = Math.PI + (bearing - Math.PI) * turn
  p.pitch = Math.atan2(y, distance) * turn + 0.026 * (1 - turn)
  const approach = 1 - clamp((distance - 285) / 1213)
  p.zoom = 1 + Math.min(2.261, Math.pow(distance / 223, 1.07)) * turn * approach
  p.yaw += (Math.PI - p.yaw) * 0.182 * (1 - approach)
  s.label = directionName[s.index] + '  ·  ' + (far.passing ? 'Passing' : Math.ceil(far.seconds) + ' s')
}
export function watch(p, mount) {
  const { x, z, y, yaw, pitch, zoom } = p
  const east = passes(x, 1, p.now),
    west = passes(x, -1, p.now)
  const index = east.passing || (!west.passing && east.seconds < west.seconds) ? 0 : 1
  p.scope = { back: { x, z, y, yaw, pitch, zoom }, rail: true, index }
  Object.assign(p, {
    x: p.deck.x + mount,
    z: p.deck.z + 53.216,
    y: p.deck.top + 2.293,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    bob: 0,
    roll: 0,
  })
  liveLine(p)
}

export const benches = []
for (let row = 0; row < 6; row++)
  for (let n = 0; n < 6; n++) {
    const index = 6 * row + n
    benches.push({
      x: -48 + row * 19 + (n - 2.5) * 1.034,
      z: 34.374,
      rail: true,
      index,
      h: 1.28,
      yaw: Math.PI + 0.307,
      pitch: -0.013,
    })
  }
const riders = [
  [1, 8, 9, 15, 22, 26, 30, 31],
  [3, 6, 11, 13, 18, 24, 27, 28, 34],
  [0, 4, 7, 13, 14, 22, 29, 32],
  [1, 2, 9, 12, 16, 20, 21, 26, 31, 35],
]
export function openBench(p) {
  const d = p.deck
  if (!d?.railside || p.lift || p.scope || p.z < d.z + 34.8 || p.z > d.z + 36.94) return
  let best = 2.256,
    chosen = null
  for (const spot of benches) {
    if (riders[d.line].includes(spot.index)) continue
    const gap = Math.hypot(p.x - d.x - spot.x, p.z - d.z - spot.z)
    if (gap < best) {
      best = gap
      chosen = spot
    }
  }
  return chosen ? { spot: chosen, c: { x: d.x, z: d.z, floor: d.top } } : null
}
const conversations = []
function regulars(line) {
  const partners = new Map()
  return riders[line].map((i) => {
    // A couple on the same bench. Never pair seats across the aisle.
    const side =
      i % 6 !== 5 && riders[line].includes(i + 1) ? 1 : i % 6 !== 0 && riders[line].includes(i - 1) ? -1 : 0
    const lo = side > 0 ? i : i - 1
    if (!side) return { i, side }
    if (!partners.has(lo)) {
      const pair = [
        { ...benches[lo], a: 0.18 },
        { ...benches[lo + 1], a: -0.18 },
      ]
      partners.set(lo, conversation(pair, 411091 + line * 61 + lo))
    }
    return { i, side, turn: partners.get(lo)[i - lo] }
  })
}
export function terraceGuests(p, t, people, sites) {
  for (const d of sites) {
    if (Math.abs(p.y - d.top) > 75 || Math.abs(p.z - d.z - 34) > 94 || Math.abs(p.x - d.x) > 164) continue
    const occupied = (conversations[d.line] ??= regulars(d.line))
    const approach = passes(d.x, -1, t)
    const glance = clamp(approach.signed / 374, -1, 1) / (1 + (approach.signed / 416) ** 2)
    for (const { i, side, turn } of occupied) {
      const { x, z } = benches[i]
      const role = turn || i % 4 ? 'listen' : 'rest'
      const look = turn ? -0.173 * glance : -0.928 * glance
      people.place(p, d.x + x, d.z + z, t + i * 0.755, i * 5 + d.line * 7, side * 0.18, 0, {
        exchange: turn?.(t),
        base: d.top,
        role,
        look,
        aboard: 'bench',
      })
    }
  }
}
