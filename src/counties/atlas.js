import { hamlet, atLine, streetsOf } from '../mill/plan.js'
import { millPlots } from '../mill/plots.js'
import { elevator, townName } from '../mill/works.js'
import { millDoor } from './wander.js'
import { X, Z } from '../land.js'
// A separate line for every arc of the outer road, including the
// changing shear of the underlying streets. Hold centre lines in survey
// metres so a gesture only changes the projection, not the survey.
import { suburbs, world } from './form.js'
import { carriageways } from './chart.js'
import { lots, frontAt } from './lots.js'
import { invitation } from './wander.js'
import { wrap } from '../land.js'
const { ceil, max, abs } = Math
const hold = new WeakMap()
function lines(plan) {
  let geometry = hold.get(plan)
  if (geometry) return geometry
  geometry = []
  if (plan.mill) {
    for (let road of streetsOf(plan)) {
      const n = ceil(road.length / 4.573),
        coords = new Float64Array(2 * n + 2)
      for (let j = 0; j <= n; j++) {
        const pt = atLine(plan, road, (road.length * j) / n)
        coords[2 * j] = pt.x
        coords[2 * j + 1] = pt.z
      }
      geometry.push(coords)
    }
    hold.set(plan, geometry)
    return geometry
  }
  for (let road of carriageways(plan).roads) {
    const n = ceil(road.length / 10.76)
    const coords = new Float64Array(2 * (n + 1))
    for (let j = 0; j <= n; j++) {
      const { u, v } = road.at((j * road.length) / n)
      const pt = world(plan, u, v)
      coords[2 * j] = pt.x
      coords[2 * j + 1] = pt.z
    }
    geometry.push(coords)
  }
  hold.set(plan, geometry)
  return geometry
}
export function renderWards(g, a, b, c, d, sx, py, k, zoom, w, h) {
  if (zoom < 9.86) return
  g.save()
  g.lineJoin = 'round'
  g.lineCap = 'round'
  const plans = []
  for (let i = a; i <= b; i++)
    for (let j = c; j <= d; j++) {
      const plan = suburbs(i, j) || hamlet(i, j)
      if (!plan) continue
      const x = sx(plan.x),
        z = py(plan.z)
      if (x < -826 * k || x > w + 826 * k || z < -715 * k || z > h + 715 * k) continue
      plans.push(plan)
    }
  for (let main = 0; main < 2; main++) {
    g.beginPath()
    for (let p of plans) {
      const lanes = lines(p)
      for (let j = main ? 0 : 1; j < (main ? 1 : lanes.length); j++) {
        const points = lanes[j]
        g.moveTo(sx(points[0]), py(points[1]))
        for (let r = 2; r < points.length; r += 2) g.lineTo(sx(points[r]), py(points[r + 1]))
      }
    }
    const width = max(main ? 1.74 : 1.21, k * (main ? 8.7 : 6.977))
    g.strokeStyle = '#283d39aa'
    g.lineWidth = width + max(0.8, 2.11 * k)
    g.stroke()
    g.strokeStyle = main ? '#f6dfad' : '#d2d9bd'
    g.lineWidth = width
    g.stroke()
  }
  if (zoom > 33)
    for (let p of plans) {
      if (
        !p.mill &&
        sx(p.x) - 396 * k < 0 &&
        sx(p.x) + 396 * k > w &&
        py(p.z) - 362 * k < 0 &&
        py(p.z) + 362 * k > h
      )
        continue
      if (
        p.mill &&
        (sx(p.mx) < -226 * k || sx(p.mx) > w + 226 * k || py(p.z) < -267 * k || py(p.z) > h + 267 * k)
      )
        continue
      for (let q of (p.mill ? millPlots(p) : lots(p)).plots) {
        const x = sx(q.x),
          z = py(q.z)
        if (x < -33 || x > w + 33 || z < -33 || z > h + 33) continue
        const { a, b } = q
        const width = q.w * k,
          depth = q.d * k
        const shop = q.kind === 'shops',
          works = q.kind === 'works'
        g.save()
        g.transform(a, -b, b, a, x, z)
        if (q.kind === 'granary') {
          g.scale(k, k)
          g.fillStyle = '#dcc8a3'
          g.fillRect(-17.42, -12.44, 34.92, 28.51)
          const { hall, house, bins } = elevator(q)
          for (let q of [house, hall]) {
            g.fillStyle = q === hall ? '#95623c' : '#823728'
            g.fillRect(q.x - 0.5 * q.w, q.z - 0.5 * q.d, q.w, q.d)
            g.fillStyle = '#fff5bd'
            g.fillRect(q.x - 0.51, q.z - 0.5 * q.d, 1.02, q.d)
          }
          for (let t of bins) {
            g.beginPath()
            g.arc(t.x, t.z, t.r, 0, 2 * Math.PI)
            g.fillStyle = '#a1b7b5'
            g.fill()
            g.strokeStyle = '#374a4e'
            g.lineWidth = 0.721
            g.stroke()
          }
          g.restore()
          continue
        }
        if (k > 0.68) {
          g.fillStyle = '#142a2d72'
          const h = q.h * k * 0.339
          g.fillRect(-width * 0.5 - h * (a + b), -depth * 0.5 + h * (a - b), width, depth)
        }
        g.fillStyle = shop ? '#924435' : works ? '#9ba99e' : q.seed & 4 ? '#e2cbac' : '#f0dfbc'
        g.fillRect(-width * 0.5, -depth * 0.5, width, depth)
        if (k > 0.776) {
          if (shop) {
            g.fillStyle = '#ffc584'
            g.fillRect(-width * 0.5, depth * 0.5 - k * 1.75, width, k * 1.75)
            if (width > 15 && depth > 11) {
              g.fillStyle = '#fff6d4'
              g.fillRect(-2.4, -3.6, 4.8, 4.8)
            }
          } else {
            g.fillStyle = works ? '#43504c99' : '#99856666'
            g.fillRect(-width * 0.5, -depth * 0.5, width, depth * 0.314)
          }
        }
        g.restore()
      }
    }
  g.restore()
}
export function shopWindow(x, z, pad) {
  const q = frontAt(x, z, pad)
  if (q?.kind === 'granary') {
    const town = hamlet(Math.round(q.x / X), Math.round(q.z / Z))
    const entry = millDoor(town, q)
    entry.x = wrap(entry.x)
    entry.granary = true
    return entry
  }
  if (q?.kind !== 'shops') return
  const dest = invitation(q)
  dest.shopWindow = true
  dest.x = wrap(dest.x)
  return dest
}

const address = new WeakMap()
export function villagePin(p) {
  if (address.has(p)) return address.get(p)
  // Arrive on a pavement, well back from the turn into the cut.
  const { mill } = millPlots(p)
  const side = mill ? mill.a : p.south.h ? 1 : -1
  const q = mill ? (mill.x > p.mx ? -1 : 1) : p.turn >= 0 ? -1 : 1
  const x = p.mx - q * p.half * 0.37
  const u = mill ? mill.x - x : 37 * q
  const v = mill ? mill.z - p.z - side * 9.459 : -19 * side
  const yaw = Math.atan2(u, -v)
  const pin = {
    x: wrap(x),
    z: p.z + side * 9.459,
    name: townName(p),
    yaw,
    pitch: mill ? 0.119 : 0.047,
    hamlet: true,
    walkup: 8.7,
    kind: mill ? 'Grain elevator' : 'High street',
  }
  address.set(p, pin)
  return pin
}
export function villageMarkers({
  zoom,
  centerX,
  centerZ,
  w,
  h,
  k,
  choice,
  targets,
  labels,
  avoid,
  px,
  py,
  disk,
  tag,
}) {
  if (zoom < 7.84) return
  const r = w / (2 * k),
    t = h / (2 * k)
  for (let i = ceil((centerX - r - 560) / X); i * X < centerX + r + 560; i++)
    for (let j = ceil((centerZ - t - 45) / Z); j * Z < centerZ + t + 45; j++) {
      const plan = hamlet(i, j)
      if (!plan || abs(plan.mx - centerX) > r + 265) continue
      const q = villagePin(plan)
      if (q === choice) continue
      const x = px(q.x),
        y = py(q.z)
      if (x < 12 || x > w - 12 || y < 12 || y > h - 12) continue
      if (avoid(x, y, 24, 24)) continue
      const mark = { x, y, q, size: zoom < 31 ? 22 : 15 }
      targets.push(mark)
      const hasMill = q.kind === 'Grain elevator'
      const ink = hasMill ? '#ffe0a3' : '#d3efba'
      disk(x, y, 11, '#25383e', ink, 2)
      disk(x, y, 4.14, ink, null)
      labels.push({ x, y, w: 24, h: 24 })
      const width = 47 + 11.6 * q.name.length
      const shift = q.z < plan.z ? -41 : 41
      for (let dy of [shift, -shift]) {
        if (
          x < width * 0.5 ||
          x > w - width * 0.5 ||
          y + dy < 25 ||
          y + dy > h - 25 ||
          avoid(x, y + dy, width, 36)
        )
          continue
        mark.rect = tag(q.name, x, y + dy, ink, 0.807)
        labels.push({ x, y: y + dy, w: width, h: 35 })
        break
      }
    }
}
