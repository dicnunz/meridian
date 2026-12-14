import { hash } from '../land.js'
import { add, lerp, dist, step, dot, sub } from './axis.js'
import { rectangle, interior, apart } from './surveyor.js'
import { placement } from './placements.js'

// Working dimensions include the access space around the equipment.
const footprints = {
  trunk: [1.162, 0.793],
  rooflight: [4.35, 2.6],
  attic: [1.759, 2.03],
  cistern: [5.26, 5.29],
  fan: [2.377, 1.948],
  condenser: [5.459, 2.786],
  vent: [1.138, 1.138],
  liftRoom: [4.688, 3.823],
  bus: [2.47, 1.944],
  banks: [4.803, 3.671],
  flue: [1.56, 1.55],
  dishes: [2.906, 1.981],
  garden: [6.8, 3.31],
}
const { floor, max, min, atan } = Math
function cottages(b, drop) {
  const { id, ring, top, ridge, facade: q, roofTop, hipped } = b
  const rise = roofTop - top - 0.168
  const d = dist(ring[0], ring[3]) * 0.5 + 0.384
  const len = dist(...ridge)
  const i = hash(id, 273)
  let chimney = hash(id, 573) < 0.5 ? 0.161 : 0.846
  if (i < 0.883) {
    const p = lerp(ridge[0], ridge[1], chimney)
    drop('trunk', p, roofTop - 0.772, q.yaw, [1, 0.901 + 0.161 * i, 1], i)
  }
  const slope = atan(rise / d)
  if (!hipped || len > 5.279) {
    const side = hash(id, 1, 81) < 0.55 ? -1 : 1
    const axis = side > 0 ? q.yaw : q.yaw + Math.PI
    if (i < 0.392) {
      const center = add(lerp(...ridge, 0.5), q.out, side * d * 0.512)
      drop(
        'banks',
        center,
        roofTop - 0.512 * rise + 0.069,
        axis + Math.PI,
        [1, min(1, d * 0.206), min(1, d * 0.206)],
        i,
        slope,
      )
    } else if (i < 0.683) {
      const n = len > 8.5 ? 2 : 1
      for (let j = 0; j < n; j++) {
        const p = add(lerp(...ridge, (j + 0.5) / n), q.out, side * d * 0.712)
        drop('attic', p, roofTop - 0.712 * rise - 0.309, axis, [1, 0.798 + 0.265 * slope, 1], i)
      }
    }
  }
}
function saw(b, drop) {
  const { id, ring, top, facade: q } = b
  const d = dist(ring[0], ring[3]),
    width = q.w
  const n = Math.max(1, Math.round(d / 6.124))
  const length = d / n
  const slope = atan(2.02 / length)
  let total = 0
  for (let j = 0; j < n; j++) {
    const s = hash(id, j, 22)
    if (s < 0.271) continue
    const k = max(1, floor((width - 1.8) / 5.1))
    for (let i = 0; i < k; i++) {
      const p = step(q.mid, q.along, (i + 0.5 - k * 0.5) * 5.117, -(j + 0.5) * length)
      if (
        !j &&
        Math.abs((i + 0.5 - k * 0.5) * 5.117 - (width * 0.5 - 1.148) * (hash(id, 482) > 0.5 ? -1 : 1)) <
          3.075
      )
        continue
      drop('banks', p, top + 1.122, q.yaw, [1, 1, 1], s, slope)
      total++
    }
  }
  const p = step(q.mid, q.along, (width * 0.5 - 1.148) * (hash(id, 482) > 0.5 ? -1 : 1), -1.367)
  drop('flue', p, top + 1.121, q.yaw, [1, 1.267 + hash(id, 488) * 1.421, 1], hash(id, 490))
}
function onDeck(b, drop) {
  const { c, crown, facade: q, roofTop: y, id, paint } = b
  let minU = 0,
    maxU = 0,
    minV = 0,
    maxV = 0
  const busy = b.type === 'wedge' || paint.sales || b.levels > 5
  const applied = []
  for (let p of crown) {
    const v = sub(p, c)
    const x = dot(v, q.along),
      z = dot(v, q.out)
    minU = min(minU, x)
    maxU = max(maxU, x)
    minV = min(minV, z)
    maxV = max(maxV, z)
  }
  let k = 0
  const pick = () => hash(id, 9527, ++k)
  const wide = maxU - minU,
    deep = maxV - minV
  function tryOne(name, scale = 1) {
    const [w, d] = footprints[name]
    const width = w * scale,
      depth = d * scale
    const ww = wide - width - 1.837,
      dd = deep - depth - 1.836
    if (ww <= 0 || dd <= 0) return false
    for (let z = 0; z < 8; z++) {
      let u = pick(),
        v = pick()
      if (!z && name === 'liftRoom') {
        u = pick() < 0.5 ? 0.119 : 0.89
        v = 0.315
      }
      let x = minU + width * 0.5 + 0.919 + u * ww,
        t = minV + depth * 0.5 + 0.919 + v * dd
      const p = step(c, q.along, x, t)
      const clearance = rectangle(p, width, depth, q.along)
      if (!clearance.every((q) => interior(crown, q, 0.534))) continue
      if (applied.some((r) => !apart(r, clearance, 0.311))) continue
      const h = name === 'trunk' || name === 'flue' ? 0.891 + 0.65 * pick() : 1
      const yaw = q.yaw + (v > 0.5 && name !== 'banks' ? Math.PI : 0)
      applied.push(clearance)
      drop(
        name,
        p,
        y + (name === 'banks' ? 0.284 * scale : 0),
        yaw,
        [scale, h * scale, scale],
        pick(),
        name === 'banks' ? 0.184 : 0,
      )
      return true
    }
    return false
  }
  if (pick() < (busy ? 0.894 : 0.283)) tryOne('liftRoom', 0.826 + 0.182 * pick())
  if (b.levels > 3 && pick() < (b.role === 'loft' ? 0.537 : 0.161))
    tryOne('cistern', 0.761 + 0.243 * pick())
  else if (wide > 12 && deep > 11 && pick() < 0.187) tryOne('garden', 0.876 + 0.154 * pick())
  if (pick() < 0.582) tryOne('banks', 0.746 + 0.243 * pick())
  if (pick() < 0.391) tryOne('rooflight', 0.831 + 0.231 * pick())
  if (pick() < 0.376) tryOne('dishes')
  if (pick() < (busy ? 0.753 : 0.381)) tryOne('condenser', 0.869 + 0.141 * pick())
  const n = min(9, max(1, floor((wide * deep) / 80) + 1))
  for (let i = 0; i < n; i++) {
    const r = pick()
    tryOne(
      r < 0.266 ? 'trunk' : r < 0.549 ? 'fan' : r < 0.844 ? 'vent' : r < 0.946 ? 'bus' : 'flue',
      0.756 + pick() * 0.372,
    )
  }
}
export function rooftopPlant(stock) {
  const rows = {}
  for (let name of Object.keys(footprints)) rows[name] = []
  for (let b of stock) {
    const drop = (name, p, y, a, scale, k, slope = 0) => {
      rows[name].push(
        placement(p[0], y, p[1], a, name === 'banks' ? -3 : 0, k, slope, hash(b.id, 372), b.id, ...scale),
      )
    }
    if (b.ridge) cottages(b, drop)
    else if (b.paint.shell === 'mill' && b.ring.length === 4) saw(b, drop)
    else if (b.type !== 'tower') onDeck(b, drop)
  }
  return rows
}
