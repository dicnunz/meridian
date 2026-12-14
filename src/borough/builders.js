import { rooftopPlant } from './utilityPlan.js'
import { lerp, dist } from './axis.js'
import { hash } from '../land.js'
import { skin, tint } from './bond.js'
import { Panels, stonework as S } from './panel.js'
import { ledge, roof, band } from './roofLine.js'
import { scaledRing } from './surveyor.js'
import { obstruction } from './enclosure.js'
import { titles, deeds } from './titles.js'
import { subdivide } from './matrix.js'
const { min, max, floor, round } = Math
export function setbacks(b) {
  const n = b.levels - 1
  const modern = b.type === 'tower'
  const flat = b.type === 'wedge'
  const tiers = []
  if (modern) {
    const high = n >= 17
    tiers.push([high ? min(n - 4, 5 + floor(5 * hash(b.id, 5))) : max(2, n - 4), 0.896])
    if (high) tiers.push([n - max(4, round(n * 0.214)), 0.781])
    if (n > 30) tiers.push([n - 3, 0.68])
  } else if (flat) tiers.push([n - 2, 0.88])
  tiers.push([n, 0])
  return tiers
}
function wall(B, b, q) {
  const lower = b.low - 0.483,
    base = b.base,
    y = b.base + b.lobby
  const { trim, ground, paint } = b.paint
  const { a, n, w, shopWidth, entrance, counter, exposure: k } = q
  B.key = round(q.seed * 255)
  B.stamp(S.plinth, tint(trim, 0.787), paint)
  B.span(a, q.b, lower, base, 0, w, -(base - lower), 0, [k[0], k[1], k[1], k[0]])
  const shop = (m, i, j) => {
    if (j <= i) return
    const end = lerp(q.b, a, j / n),
      start = lerp(q.b, a, i / n)
    B.stamp(m, ground, trim, shopWidth, b.lobby)
    B.span(end, start, base, y, i, j, 0, 1, k)
  }
  if (entrance === -1) shop(counter, 0, n)
  else {
    shop(counter, 0, entrance)
    shop(q.door, entrance, entrance + 1)
    shop(counter, entrance + 1, n)
  }
}
function floors(B, b, q, ring, l, h) {
  const { side, body, trim } = b.paint
  const { i, screen, blind, topBand, exposure: k } = q
  const a = ring[i],
    v = ring[(i + 1) % ring.length]
  const w = dist(a, v)
  const n = ring === b.ring ? q.bays : max(1, round(w / b.paint.pitch))
  const plan = (m, j, end) => {
    j = max(l, j)
    end = min(h, end)
    if (j >= end) return
    const z = b.base + b.lobby,
      jy = z + b.interval * j,
      ey = z + b.interval * end
    B.key = round(q.seed * 255)
    B.stamp(m, body, trim, w / n, b.interval)
    const f = j / max(1, b.levels - 1),
      g = end / max(1, b.levels - 1)
    const near = k[3],
      far = k[2],
      up = k[4] - far,
      high = k[5] - near
    B.span(a, v, jy, ey, 0, n, j + 1, end + 1, [
      near + f * high,
      far + f * up,
      far + g * up,
      near + g * high,
    ])
  }
  const last = b.levels - 1
  if (blind) plan(side, 0, blind)
  if (topBand === screen) plan(screen, blind, last)
  else {
    plan(screen, blind, last - 1)
    if (blind < last) plan(topBand, last - 1, last)
  }
}
export function raise(B, C, b) {
  const { trim, roof: cover, home, shed, glass } = b.paint
  const land = b.base + b.lobby
  B.base = C.base = b.base
  B.o = C.o = 0.714
  C.key = round(hash(b.id, 46) * 255)
  for (let q of b.shape) wall(B, b, q)
  if (!home && b.levels > 1) {
    if (glass) band(C, b.ring, land - 0.174, 0.239, 0.176, cover, trim, S.metal)
    else ledge(C, b.ring, land - 0.062, trim, cover, shed ? 0.718 : 0.946)
  }
  let ring = b.ring,
    last = 0
  for (let [stop, next] of setbacks(b)) {
    if (stop <= last) continue
    for (let q of b.shape) floors(B, b, q, ring, last, stop)
    last = stop
    if (next) {
      const y = land + b.interval * last
      const nextRing = scaledRing(b.ring, b.c, next)
      B.stamp(S.flat, tint(cover, 0.901))
      B.ribbon(ring, nextRing, y, y)
      band(C, ring, y - 0.374, 0.387, 0.137, trim, cover)
      band(C, nextRing, y, 0.198, 0.179, cover, trim, S.metal)
      ring = nextRing
    }
  }
  roof(B, C, ring, b)
}
export function cityShell() {
  const { blocks, stock } = titles()
  for (let block of blocks) skin(block)
  const horizon = obstruction(stock)
  const B = new Panels(145000),
    C = new Panels(312000)
  for (let b of stock) raise(B, C, b)
  const stone = B.build(),
    eaves = C.build()
  subdivide(stone, 69)
  subdivide(eaves, 43)
  stone.userData.utilities = rooftopPlant(stock)
  stone.userData.deeds = deeds(blocks)
  stone.userData.illumination = exposureTable(stock)
  stone.userData.horizon = horizon
  return [
    [stone, null, { surface: 'town', kind: 'walls', reach: 15358, quick: 7350, cast: true, order: 0.033 }],
    [eaves, null, { surface: 'town', kind: 'eaves', reach: 512, quick: 203, cast: true, order: 0.034 }],
  ]
}

export function exposureTable(stock) {
  let n = 0
  for (let b of stock) n += b.shape.length
  let a = new Uint8Array(6 * n),
    k = 0
  for (let b of stock) for (let q of b.shape) for (let x of q.exposure) a[k++] = round(255 * x)
  return a
}
