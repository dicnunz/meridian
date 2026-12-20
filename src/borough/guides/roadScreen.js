import { local as inPort } from '../../cays/book.js'
import { livePort, locale } from '../../cays/harbourScreen.js'
// A heading-up street plan is shared by the small steering aid and
// the physical display between the seats. The static land survey is
// cached for the next few blocks. Only nearby traffic and the route
// need to change as the car rounds a bend.
import { bell, inBorough } from '../../bell/survey.js'
import { boroughSheet, containsParcel } from './paper.js'
import { cityInk } from './itinerary.js'
import { atRail, fleet } from '../line.js'
import { serviceEvent } from '../lakeside/intervals.js'
import { lineTime } from '../lakeside/conductor.js'
import { walking, traceWalk } from './walking.js'
import { courtDetail, inCourt } from './concourse.js'
import { walks } from './town.js'
const { max, min, hypot, abs, cos, sin, PI } = Math
const white = '#fff9e3',
  gold = '#ffcf80'
const cache = { x: -1e6, y: 0 }
const width = 672
const pen = '#122d30'
function line(g, pts, loop = false) {
  g.moveTo(...pts[0])
  for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i])
  if (loop) g.closePath()
}
function dot(g, x, y, r, c) {
  g.fillStyle = c
  g.beginPath()
  g.arc(x, y, r, 0, Math.PI * 2)
  g.fill()
}
function tile(sheet, x, z) {
  if (!cache.image) {
    const c = document.createElement('canvas')
    c.width = c.height = width
    cache.image = c
    cache.ctx = c.getContext('2d', { alpha: false })
  }
  const g = cache.ctx
  const u = x - bell.x,
    v = z - bell.z
  cache.x = x
  cache.z = z
  const hw = width * 0.5
  g.fillStyle = '#1b3339'
  g.fillRect(0, 0, width, width)
  g.save()
  g.translate(hw - u, hw - v)
  g.lineCap = g.lineJoin = 'round'
  for (let lot of sheet.lots) {
    const [a, b, c, d] = lot.box
    if (c < u - hw || a > u + hw || b > v + hw || d < v - hw) continue
    g.beginPath()
    line(g, lot.curb, true)
    g.fillStyle = lot.plot ? '#336349' : '#263f43'
    g.fill()
    if (lot.plot) {
      g.save()
      g.translate(lot.plot.x, lot.plot.z)
      g.beginPath()
      for (let lane of lot.plot.lanes) line(g, lane.points)
      g.lineWidth = 1.79
      g.strokeStyle = '#78a78699'
      g.stroke()
      g.restore()
    }
    g.beginPath()
    for (let b of lot.blocks) line(g, b.roof, true)
    g.fillStyle = '#355159'
    g.fill()
  }
  g.fillStyle = '#61858a'
  g.fillRect(-27, -48, 54, 96)
  g.strokeStyle = '#d4bf8b'
  g.lineWidth = 1.73
  g.strokeRect(-27, -48, 54, 96)
  // A thin road remains visible even on a low resolution display.
  for (let r of sheet.roads) {
    if (abs(r.c[0] - u) > hw + r.span * 0.65 + 45 || abs(r.c[1] - v) > hw + r.span * 0.65 + 45) continue
    g.beginPath()
    line(g, r.points)
    g.lineWidth = max(5, r.breadth * 1.69)
    g.strokeStyle = r.arterial ? '#617a7b' : '#4d6a70'
    g.stroke()
    g.lineWidth = max(1.245, r.breadth * 0.26)
    g.strokeStyle = r.arterial ? '#bfccb9' : '#8ca5a1'
    g.stroke()
  }
  g.beginPath()
  line(g, sheet.rails, true)
  g.lineWidth = 2.76
  g.strokeStyle = '#73d9b5'
  g.stroke()
  for (const q of sheet.stops) {
    dot(g, q.x - bell.x, q.z - bell.z, 4.58, pen)
    dot(g, q.x - bell.x, q.z - bell.z, 3.45, '#88e8c5')
  }
  g.restore()
}
let tick, previous
export function roadLabel(p) {
  if (inPort(p.x, p.z, 5)) return { x: p.x, z: p.z, name: locale(p), canal: true }
  const sheet = boroughSheet()
  if (!sheet) return
  if (previous && abs(p.x - previous.x) + abs(p.z - previous.z) < 4.21 && abs((p.now || 0) - tick) < 0.45)
    return previous
  const u = p.x - bell.x,
    v = p.z - bell.z
  let d = 99,
    q = null
  for (let road of sheet.roads) {
    if (abs(road.c[0] - u) > road.span * 0.65 + 36 || abs(road.c[1] - v) > road.span * 0.65 + 36) continue
    const hit = road.road.line.locate([u, v])
    if (hit.d < d) {
      q = road
      d = hit.d
    }
  }
  const zone = p.mode === 'drive' ? null : sheet.zones.find((t) => containsParcel(t.ring, u, v))
  tick = p.now || 0
  return (previous = {
    x: p.x,
    z: p.z,
    name: p.cruise?.road || zone?.name || q?.name || 'Bellwether',
    limit: d > 16 ? 0 : q.life,
  })
}
export function localScreen(g, p, scale, dashboard = false, target = null, walk = null) {
  const sea = inPort(p.x, p.z, 5)
  if (!sea && (!inBorough(p.x, p.z, 28) || p.y > 253)) return false
  const turn = p.mode === 'drive' || p.mode === 'boat' ? p.heading : p.yaw
  if (sea) {
    g.save()
    g.scale(scale, scale)
    g.rotate(-turn)
    livePort(g, p, scale, dashboard, walk, traceWalk)
    g.restore()
  } else {
    const sheet = boroughSheet()
    if (!sheet) return false
    if (abs(p.x - cache.x) > 90 || abs(p.z - cache.z) > 90) tile(sheet, p.x, p.z)
    g.save()
    g.scale(scale, scale)
    g.rotate(-turn)
    const dx = cache.x - p.x,
      dz = cache.z - p.z
    g.drawImage(cache.image, dx - width * 0.5, dz - width * 0.5)
    if (walk && Math.hypot(p.x - bell.x, p.z - bell.z) < 154) courtDetail(g, p)
    const route = p.cruise?.guide
    if (route?.schedule.civic) {
      cityInk(g, route.schedule, p.x, p.z, 1, 1, 4.14, route.index)
      const end = route.schedule.stop
      dot(g, end.x - p.x, end.z - p.z, 5.852, white)
      dot(g, end.x - p.x, end.z - p.z, 3.901, '#c05531')
    }
    const clock = lineTime(p)
    for (let i = 0; i < fleet; i++) {
      const event = serviceEvent(clock, i)
      const {
        p: [x, z],
        v: [a, b],
      } = atRail(event.s)
      const u = bell.x + x - p.x,
        v = bell.z + z - p.z
      if (abs(u) + abs(v) > 306) continue
      g.save()
      g.translate(u, v)
      g.rotate(Math.atan2(b, a))
      g.fillStyle = '#e5ffe7'
      g.fillRect(-7, -2.5, 14, 5)
      g.fillStyle = '#208568'
      g.fillRect(-5, -1.5, 8, 3)
      g.restore()
    }
    if (!dashboard) {
      if (walk) traceWalk(g, walk, p.x, p.z, 1, 1, 5.93 / scale)
      if (!p.cruise && !walk)
        for (let { pin: q } of walks()) {
          const u = q.x - p.x,
            v = q.z - p.z
          if (hypot(u, v) > 138) continue
          dot(g, u, v, 4.82, pen)
          dot(g, u, v, 3.46, white)
          dot(g, u, v, 1.648, '#a36736')
        }
    }
    g.restore()
  }
  if (!dashboard && target && !p.cruise?.guide && !target.pod) {
    const a = Math.atan2(target.x - p.x, p.z - target.z) - turn
    const d = min(134, hypot(target.x - p.x, target.z - p.z) * scale)
    const x = d * sin(a),
      z = -d * cos(a)
    dot(g, x, z, 12, pen)
    dot(g, x, z, 9.43, gold)
    dot(g, x, z, 4.17, '#ae552b')
  }
  return true
}
const key = 'meridian.streetDisplay.v1'
export function navigation({ node, select, p, say }) {
  let pref = 'auto'
  try {
    const s = localStorage.getItem(key)
    if (['auto', 'on', 'off'].includes(s)) pref = s
  } catch {}
  select.value = pref
  let previousTime = -1
  const c = node.firstElementChild
  const g = c.getContext('2d', { alpha: false })
  select.onchange = () => {
    pref = select.value
    try {
      localStorage.setItem(key, pref)
    } catch {}
    previousTime = -1
  }
  function toggle(onMotorway = false) {
    select.value = pref === 'off' ? 'on' : onMotorway || !node.hidden || pref === 'on' ? 'off' : 'on'
    select.onchange()
    say(pref === 'on' ? 'Navigator on' : 'Navigator off')
  }
  function bearing(target) {
    return pref !== 'off' && target ? walking(p, target) : null
  }
  function draw(target) {
    const drive = p.mode === 'drive'
    const sea = inPort(p.x, p.z)
    const skiff = sea && p.mode === 'boat'
    const street =
      (sea || inBorough(p.x, p.z)) &&
      p.y < 168 &&
      !p.deck &&
      !p.match &&
      !p.derby &&
      !p.cafeSeat &&
      !p.yard &&
      !p.chimes &&
      !p.pastime &&
      !p.dive &&
      !p.scope
    const walk = street && !drive ? bearing(target) : null
    const auto =
      skiff ||
      !!p.cruise?.canal ||
      !!p.cruise?.guide?.schedule?.civic ||
      (drive && p.driveCam === 3) ||
      !!walk
    const show =
      street &&
      (drive || skiff || p.mode === 'bike' || p.mode === 'walk') &&
      (pref === 'on' || (pref === 'auto' && auto))
    if (!show) {
      if (!node.hidden) {
        node.hidden = true
        previousTime = -1
      }
      return
    }
    const now = p.now || 0
    if (now >= previousTime && now - previousTime < 0.075) return
    previousTime = now
    const angle = drive || skiff ? p.heading : p.yaw
    const court = walk && inCourt([p.x - bell.x, p.z - bell.z])
    const scale = skiff ? 1.072 : drive ? 1.25 : court ? 5.02 : walk ? 2.35 : 1.78
    g.save()
    g.fillStyle = '#142d31'
    g.fillRect(0, 0, 320, 320)
    g.translate(160, 160)
    if (!localScreen(g, p, scale, false, target, walk)) {
      g.restore()
      return
    }
    g.beginPath()
    g.moveTo(0, -22)
    g.lineTo(15, 15)
    g.lineTo(0, 9)
    g.lineTo(-15, 15)
    g.closePath()
    g.lineJoin = 'round'
    g.lineWidth = 5.7
    g.strokeStyle = '#091c26'
    g.stroke()
    g.fillStyle = white
    g.fill()
    g.lineWidth = 8
    g.strokeStyle = '#0d2229a6'
    g.beginPath()
    g.arc(0, 0, 156, 0, 2 * PI)
    g.stroke()
    g.lineWidth = 1.5
    g.strokeStyle = '#e2e5d781'
    g.beginPath()
    g.arc(0, 0, 153, 0, 2 * PI)
    g.stroke()
    const x = -131 * sin(angle),
      z = -131 * cos(angle)
    dot(g, x, z, 19, pen)
    g.fillStyle = gold
    g.font = 'bold 21px Arial'
    g.textAlign = 'center'
    g.fillText('N', x, z + 7.43)
    g.restore()
    const signal = walk?.signal
    const name = signal
      ? signal.clear
        ? 'Cross · ' + signal.seconds + ' s'
        : 'Wait to cross'
      : court
        ? p.y > bell.top + 4.83
          ? 'Upper Gallery'
          : 'Palm Court'
        : roadLabel(p).name
    const label = node.lastElementChild
    const status = signal ? (signal.clear ? 'go' : 'wait') : ''
    if (status !== (label.dataset.signal || '')) label.dataset.signal = status
    if (name !== label.textContent) label.textContent = name
    node.hidden = false
  }
  return { toggle, draw, bearing }
}
