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
      const plan = suburbs(i, j)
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
      if (sx(p.x) - 396 * k < 0 && sx(p.x) + 396 * k > w && py(p.z) - 362 * k < 0 && py(p.z) + 362 * k > h)
        continue
      for (let q of lots(p).plots) {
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
  if (q?.kind !== 'shops') return
  const dest = invitation(q)
  dest.shopWindow = true
  dest.x = wrap(dest.x)
  return dest
}
