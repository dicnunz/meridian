// Retained heading-up plan. The roads on the physical dashboard,
// two waterbuses on the skiff's pilot display and the dotted line
// on foot use the same projection. Static ink only changes on a move
// large enough to reveal territory beyond the edge of the cache.
import { harbour, beacon, links, islands, outlines, span, shore } from './book.js'
import { landingSpots, bookOfNames } from './directory.js'
import { streets } from './lots.js'
import { marina } from './moorings.js'
import { sailing } from './crossing.js'
import { passageTime } from './passage.js'
import { quayCars } from './avenues.js'
import { citrine } from './crosshall.js'
const { abs, PI, hypot } = Math
const spanSize = 654
let cache
export function locale(p) {
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  if (hypot(x - beacon.x, z - beacon.z) < 29) return 'Watch Light'
  if (abs(x - citrine.x) < 20 && abs(z - citrine.z) < 21) return 'Citrine Market'
  const island = shore(x, z)
  if (island) return island.name
  if (p.mode === 'boat' || p.dive) {
    if (abs(z + 124.5) < 45) return 'Pilot Channel'
    if (abs(x + 82.5) < 44) return 'The Reach'
    const nearest = shore(x, z, 48)
    return nearest?.name ?? 'Lantern Islands'
  }
  const bridge = span(x, z, 2)
  if (bridge) return (bridge.to || bridge.from).name + ' Bridge'
  const step = landingSpots.find((q) => hypot(q.x - p.x, q.z - p.z) < 18.6)
  return step?.kind ?? 'Lantern Islands'
}
function tile(x, z) {
  if (!cache) {
    const sheet = document.createElement('canvas')
    sheet.width = sheet.height = spanSize * 1.5
    cache = { sheet, ctx: sheet.getContext('2d', { alpha: false }) }
  }
  const g = cache.ctx
  cache.x = x
  cache.z = z
  g.fillStyle = '#112f40'
  g.fillRect(0, 0, cache.sheet.width, cache.sheet.height)
  g.save()
  g.scale(1.5, 1.5)
  g.translate(spanSize / 2 - x, spanSize / 2 - z)
  g.lineCap = 'round'
  const visible = (q, pad = 0) => abs(q.x - x) < spanSize / 2 + pad && abs(q.z - z) < spanSize / 2 + pad
  for (let o of islands) {
    if (!visible(o, 94)) continue
    g.beginPath()
    for (let [dx, dz] of outlines(o)) g.lineTo(o.x + dx, o.z + dz)
    g.closePath()
    g.lineJoin = 'bevel'
    g.strokeStyle = '#679392'
    g.lineWidth = 1.632
    g.stroke()
    g.fillStyle = '#345052'
    g.fill()
    g.fillStyle = '#4b7265'
    for (let a of o.areas) if (a.usage === 'park') g.fillRect(a.x - a.w / 2, a.z - a.d / 2, a.w, a.d)
  }
  const H = streets()
  g.fillStyle = '#456467'
  for (let q of H.lots) {
    if (!visible(q, 26)) continue
    const w = abs(q.c) < 0.3 ? q.d : q.w,
      d = abs(q.c) < 0.3 ? q.w : q.d
    g.fillRect(q.x - w / 2, q.z - d / 2, w, d)
  }
  g.fillStyle = '#b18757'
  g.fillRect(citrine.x - 20, citrine.z - 24, 40, 48)
  const road = (x, z, a, b) => {
    g.moveTo(x, z)
    g.lineTo(a, b)
  }
  g.lineCap = 'butt'
  g.beginPath()
  for (let q of links)
    if (visible(q, 107)) {
      if (q.along) road(q.a, q.z, q.b, q.z)
      else road(q.x, q.a, q.x, q.b)
    }
  g.strokeStyle = '#3e5761'
  g.lineWidth = 14.65
  g.stroke()
  for (let o of islands)
    if (visible(o, 94)) {
      road(o.a, o.z, o.b, o.z)
      road(o.x, o.c, o.x, o.e)
    }
  g.lineWidth = 9.11
  g.strokeStyle = '#718487'
  g.stroke()
  g.lineWidth = 1.717
  g.strokeStyle = '#c8c396'
  g.stroke()
  g.fillStyle = '#b18f5b'
  g.fillRect(beacon.x - 2.54, beacon.z + 16, 5.08, 23.56)
  dot(g, beacon.x, beacon.z, beacon.r, '#b18f5b')
  g.fillStyle = '#618585'
  for (const boat of marina().boats)
    if (visible(boat, 49)) {
      g.fillRect(boat.x - boat.w, boat.z - boat.d, boat.w * 2, boat.d * 2)
    }
  for (let q of landingSpots) {
    const a = q.stopHere
    if (!visible(a, 15)) continue
    g.fillStyle = '#e8e1c8'
    if (q.line) g.fillRect(a.x - 14, a.z - 2, 14, 4)
    else g.fillRect(a.x - 2, a.z - 14, 4, 14)
    const u = a.x - a.c * 13,
      v = a.z + a.s * 13
    dot(g, u, v, 5.741, '#e5ecd4')
    dot(g, u, v, 4.427, q.line ? '#2277c6' : '#c13c2b')
  }
  for (let [i, q] of bookOfNames().marks.entries()) {
    if (i > 14) continue
    const u = q.x - harbour.x,
      v = q.z - harbour.z
    dot(g, u, v, 3.82, '#183238')
    dot(g, u, v, 2.38, '#ffd38a')
  }
  g.restore()
  return cache
}
const ferry = [{}, {}]
function dot(g, x, z, r, color) {
  g.fillStyle = color
  g.beginPath()
  g.arc(x, z, r, 0, PI * 2)
  g.fill()
}
export function livePort(g, p, scale, dashboard, walk, trace) {
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  if (!cache || abs(x - cache.x) > 105 || abs(z - cache.z) > 105) tile(x, z)
  g.drawImage(cache.sheet, cache.x - x - spanSize / 2, cache.z - z - spanSize / 2, spanSize, spanSize)
  const range = dashboard ? 194 : 180 / scale
  const time = passageTime(p, p.now || 0)
  for (let i = 0; i < 2; i++) {
    const q = sailing(i, time, ferry[i]),
      dx = q.x - x,
      dz = q.z - z
    if (abs(dx) > range || abs(dz) > range) continue
    g.save()
    g.translate(dx, dz)
    g.rotate(-q.a)
    g.scale(q.heading, q.heading)
    g.fillStyle = i ? '#4899e5' : '#db6e53'
    g.lineWidth = 1.147
    g.strokeStyle = '#f7f2d8'
    g.beginPath()
    g.moveTo(0, 10)
    g.lineTo(3.46, 6)
    g.lineTo(3.46, -9.22)
    g.lineTo(-3.46, -9.22)
    g.lineTo(-3.46, 6)
    g.closePath()
    g.fill()
    g.stroke()
    g.restore()
  }
  if (p.mode !== 'boat' && p.mode !== 'dive') {
    for (let q of quayCars.cars) {
      const u = q.x - p.x,
        v = q.z - p.z
      if (abs(u) > range || abs(v) > range) continue
      g.save()
      g.translate(u, v)
      g.transform(-q.fz, q.fx, -q.fx, -q.fz, 0, 0)
      g.fillStyle = q.brake ? '#f78c62' : '#fff1d4'
      g.fillRect(-1.2, -2.46, 2.4, 4.92)
      g.restore()
    }
  }
  if (p.cruise?.canal) {
    const d = p.cruise.canal
    const q = course()[d.index]
    g.beginPath()
    for (let j = 0; j < 145; j += 2.618) {
      const k = roadAt(q, d.d + j)
      g.lineTo(k.x - p.x, k.z - p.z)
    }
    g.lineWidth = 3.639
    g.strokeStyle = '#0c464f'
    g.stroke()
    g.lineWidth = 1.992
    g.strokeStyle = '#8dffdd'
    g.stroke()
  }
  if (!dashboard && walk) trace(g, walk, p.x, p.z, 1, 1, 5.989 / scale)
}
import { routes as course, roadAt } from './tidalRoad.js'
