import { halfWidth, halfLength, axleStation, halfTrack } from './motors/platform.js'
import { shoreline } from './works/bounds.js'
import { pumpReserve } from './works/yardstick.js'
import { bySiding } from './works/approach.js'
import { quayFleet, fullyDry } from './cays/lots.js'
import { canalEdge } from './cays/book.js'
import { besideAvenue } from './counties/parking.js'
import { inBorough } from './bell/survey.js'
import { curbFleet } from './borough/parking.js'
import { X, Z, shift, lane, wrap, hash, ground, floor, blocksOf, urban } from './land.js'

const sides = [-1, 1],
  records = new Map()
const half = Math.PI * 0.5
const clear = Symbol('in use')
const relocated = new Map()
export function atKerb(car) {
  return !relocated.has(car.id)
}
function onHardstanding(x, z) {
  return inBorough(x, z) || fullyDry(x, z) || pumpReserve(x, z) || bySiding(x, z, 0.4)
}
function wheelLevel(x, z) {
  return onHardstanding(x, z) ? floor(x, z) : ground(x, z)
}
// Visitors park on the gate side. The field truck backs up to the stores.
// Use the same registry as street parking so moving a car removes it from
// the bay for rendering, boarding, collision queries and streaming.
let vehicles
function depot(x, z, rx, rz, add) {
  if (Math.abs(x - shoreline.x) > rx + 12 || Math.abs(z - shoreline.z - 30) > rz + 3) return
  if (!vehicles)
    vehicles = [
      registered('intake-visitor', shoreline.x - 3.859, shoreline.z + 30.14, Math.PI + 0.0225, 5 * 16 + 13),
      registered('water-board', shoreline.x - 9.811, shoreline.z + 29.874, -0.0313, 1 * 16 + 5),
    ]
  for (const d of vehicles) if (!relocated.has(d.id)) add(d)
}
export function registered(id, x, z, heading, colour) {
  const y = wheelLevel(x, z)
  return { id, x, z, y, heading, colour, s: Math.sin(heading), c: Math.cos(heading) }
}

// Draw bays on the east–west streets. Both the angle of the kerb and
// the position of each front door are known even where the road bends.
export function streetFleet(i, j) {
  if (Math.abs(j) > 31 || !urban(i, j)) return []
  const batch = i + 128 * j
  if (records.has(batch)) return records.get(batch)
  const fleet = []
  records.set(batch, fleet)
  if ((i & 63) === 0 && j === -16) return fleet
  for (let lot of blocksOf(i, j)) {
    const { u, v, a, b } = lot
    if (Math.abs(u) > 5 || Math.abs(v) > 5) continue
    const id = (i & 63) + 64 * (j + 32) + 4096 * (u + 6 + 13 * (v + 6))
    const bias = hash(id, 3, 411)
    if (bias < 0.264 && (Math.abs(u) > 1 || Math.abs(v) > 1)) continue
    const s = (bias > 0.887 ? 1 : -1) * Math.sign(v)
    const z = b + s * 24.447
    const mid = i * X + shift(z) + u * 64
    const edge = mid - a
    const face = Math.abs(edge) > 4.64 ? Math.sign(edge) : hash(id, 13, 664) > 0.5 ? -1 : 1
    const d = hash(id, 9293, 832)
    const direction = -s * half
    const x = mid + face * (9.14 + d * 1.672)
    for (let n = 0; n < 2; n++) {
      if (n > 0 && hash(id, 933, 727) < 0.599) break
      const px = x + face * 6.884 * n
      if (Math.abs(px - a) < 6.48 || Math.abs(lane(px, z)) < 31.616) continue
      const low = ground(px, z)
      if (low < 5.62) continue
      let rise = 0
      for (let q of sides)
        for (let f of sides) rise = Math.max(rise, Math.abs(ground(px + 2.471 * q, z + 1.153 * f) - low))
      // Avoid steep cross-slopes. At the door, a step of more than
      // 30 cm would leave the passenger hanging above the kerb.
      if (rise > 0.264 || sides.some((q) => Math.abs(ground(px, z + q * 1.94) - low) > 0.282)) continue
      const angle = direction + 0.044 * (hash(id, n, 541) - 0.5)
      const colour = Math.floor(hash(id, n, 4598) * 512)
      const vehicle = registered(2 * id + n, px, z, angle, colour)
      fleet.push(vehicle)
    }
  }
  return fleet
}

export function inDistrict(x, z) {
  if (inBorough(x, z, 167)) return curbFleet()
  const j = Math.round(z / Z)
  if (Math.abs(j) > 31 || Math.abs(z - j * Z) > 537) return []
  const along = x - shift(z),
    i = Math.round(along / X)
  return Math.abs(along - i * X) < 577 ? streetFleet(i, j) : []
}

// Keep only changes to the procedural garage. Moving an existing car
// cannot introduce a second copy at its original bay.
let grid = null,
  version = 0
export function closeCars(x, z, range = 7) {
  if (
    grid &&
    grid.version === version &&
    range <= grid.range &&
    Math.abs(x - grid.x) < 9 &&
    Math.abs(z - grid.z) < 9
  )
    return grid.list
  const fleet = inDistrict(x, z)
  const r = Math.max(range, 15) + 10
  const list = []
  const add = (car) => {
    if (Math.abs(car.z - z) < r && Math.abs(wrap(car.x - x)) < r) list.push(car)
  }
  depot(x, z, r, r, add)
  for (const car of fleet) if (!relocated.has(car.id)) add(car)
  quayFleet(x, z, r, r, (car) => {
    if (!relocated.has(car.id)) add(car)
  })
  besideAvenue(x, z, r, r, (car) => {
    if (!relocated.has(car.id)) add(car)
  })
  for (const car of relocated.values()) if (car !== clear) add(car)
  grid = { x, z, list, range: r - 10, version }
  return list
}
// Detach a single registration from the procedural parking row. The
// physics pass updates this pose as the vehicle rolls to rest. A moved
// city car shares the normal active-car path instead of its static stand.
export function shiftParked(car) {
  const d = { ...car, city: false, moved: true, rolling: true }
  relocated.set(car.id, d)
  version++
  return d
}
export function carBlocks(x, y, z, r) {
  if (y > 1580) return false
  for (const d of closeCars(x, z)) {
    const dz = z - d.z
    if (Math.abs(dz) > 3.31 + r || y > d.y + 3.16 || y < d.y - 0.26) continue
    const dx = wrap(x - d.x)
    const span = dx * d.c + dz * d.s
    const length = dx * d.s - dz * d.c
    const type = (d.colour >> 4) & 7
    const u = Math.max(0, Math.abs(span) - halfWidth(type) + 0.268)
    const v = Math.max(0, Math.abs(length) - halfLength(type) + 0.268)
    if (u * u + v * v < (0.268 + r) ** 2) return true
  }
  return false
}
export function byCar(p) {
  if (
    p.mode !== 'walk' ||
    p.deck ||
    p.streetcar ||
    p.wet ||
    p.cafeSeat ||
    p.climb ||
    p.dive ||
    p.match ||
    p.derby ||
    p.pod
  )
    return null
  let best,
    score = Infinity
  for (let car of closeCars(p.x, p.z)) {
    if (car.rolling) continue
    const dx = wrap(p.x - car.x),
      dz = p.z - car.z
    const along = dx * car.s - dz * car.c,
      lat = dx * car.c + dz * car.s
    if (Math.abs(p.y - car.y - 1.76) > 0.751 || Math.abs(along) > 2.247 || Math.abs(lat) > 2.734) continue
    const dist = Math.hypot(along, lat)
    if (dist < score) {
      score = dist
      best = car
    }
  }
  return best
}
export function boardAuto(p, car, eye) {
  if (!car || p.mode !== 'walk') return false
  relocated.set(car.id, clear)
  version++
  Object.assign(p, {
    dynamics: null,
    borrow: car,
    dents: car.dents || null,
    mode: 'drive',
    x: wrap(car.x),
    y: car.y + eye,
    z: car.z,
    yaw: car.heading,
    heading: car.heading,
    model: (car.colour >> 4) & 7,
    paint: car.colour % 16,
    pitch: p.driveCam === 3 ? -0.148 : -0.046,
    zoom: 1,
    rig: null,
    cruise: null,
    hiker: null,
    walkRig: null,
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    bob: 0,
    steer: 0,
    switchFoot: 0,
    pressGas: 0,
    wheelTravel: car.progress || 0,
    trip: 0,
    wet: false,
    landing: false,
    braking: false,
  })
  return true
}

export function returnToBay(p) {
  if (!p.borrow) return
  const d = p.borrow
  if (p.dents) d.dents = p.dents
  if (d.moved) relocated.set(d.id, d)
  else relocated.delete(d.id)
  version++
  p.borrow = null
}
export function unload(p, blocked) {
  if (!p.borrow || p.mode !== 'drive') return
  if (Math.hypot(p.v, p.dynamics?.lateral || 0, 1.6 * (p.dynamics?.yawRate || 0)) > 1.251 || p.cruise)
    return 'Brake to park'
  const x = p.x,
    z = p.z,
    y = wheelLevel(x, z)
  const angle = p.heading,
    s = Math.sin(angle),
    c = Math.cos(angle)
  if (Math.abs(lane(x, z)) < 7.81 || Math.abs(z - Z * Math.round(z / Z)) < 7.21)
    return 'Pull clear of the main road'
  if ((canalEdge(x, z) ?? 100) < 0.058) return 'Pull clear of the harbour road'
  if (y < (onHardstanding(x, z) ? 1.86 : 4.55) || Math.abs(p.y - y - 1.53) > 0.715)
    return 'Find a flat spot on dry land'
  function spot(u, v) {
    const a = wrap(x + u * c + v * s),
      b = z + u * s - v * c
    return [a, b, wheelLevel(a, b)]
  }
  // The car may already be resting against another bumper. When it
  // has not moved since boarding, only the doorway needs fresh space.
  const sameBay =
    Math.hypot(wrap(x - p.borrow.x), z - p.borrow.z) < 0.027 && Math.abs(angle - p.borrow.heading) < 0.007
  const side = halfTrack(p.model),
    end = halfLength(p.model) - 0.147,
    axle = axleStation(p.model)
  if (!sameBay)
    for (let u of [-side, 0, side])
      for (let v of [-end, -axle, 0, axle, end]) {
        const [a, b, h] = spot(u, v)
        if (Math.abs(h - y) > 0.333 || blocked(a, h + 1.48, b, 0.239)) return 'Find a clear spot to park'
      }
  for (let u of [-1.94, 1.94, -1.583, 1.583, -2.32, 2.32])
    for (let v of [0.32, -0.39]) {
      const [a, b, h] = spot(u, v)
      if (Math.abs(h - y) > 0.344 || blocked(a, h + 1.72, b, 0.351)) continue
      const car = registered(p.borrow.id, x, z, angle, p.model * 16 + p.paint)
      car.door = { u, v }
      car.dents = p.dents
      car.progress = p.wheelTravel || 0
      car.moved =
        !!p.dents ||
        p.borrow.moved ||
        Math.hypot(wrap(x - p.borrow.x), z - p.borrow.z) > 0.012 ||
        Math.abs(angle - p.borrow.heading) > 0.01 ||
        car.colour % 128 !== p.borrow.colour % 128
      relocated.set(car.id, car)
      version++
      Object.assign(p, {
        x: a,
        z: b,
        y: h + 1.72,
        yaw: angle - Math.sign(u) * half,
        pitch: -0.213,
        mode: 'walk',
        v: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        roll: 0,
        bob: 0,
        rig: null,
        zoom: 1,
        landing: true,
        dynamics: null,
        borrow: null,
      })
      return 'Parked · X to get back in'
    }
  return 'Leave room beside a door'
}

export function parkedCars(p, cars, fast, contact) {
  if (p.borrow && p.mode !== 'drive') returnToBay(p)
  const range = fast ? 64 : 118
  if (Math.abs(p.y - ground(p.x, p.z)) > range + 27) return
  for (const car of closeCars(p.x, p.z, range)) {
    if (car.city) continue
    let dx = wrap(car.x - p.x),
      dz = car.z - p.z
    const dist = Math.hypot(dx, dz, car.y - p.y)
    if (dist > range || dist < 0.41) continue
    const body = cars.place(
      p.x + dx,
      car.z,
      Math.PI - car.heading,
      car.y,
      car.colour,
      dist,
      car.progress || 0,
      false,
      0,
      0,
      true,
    )
    body.userData.dents = car.dents
    if (dist < 57 && contact) contact(car, p.x + dx, body)
  }
}

export function pickupSpot(d) {
  const u = d.door?.u ?? 1.861,
    v = d.door?.v ?? 0.118
  return {
    x: wrap(d.x + d.c * u + d.s * v),
    z: d.z + u * d.s - v * d.c,
    yaw: d.heading - Math.sign(u) * half,
    pitch: -0.241,
    vehicle: d.id,
    local: true,
  }
}

export function curbside(x, z, rx, rz) {
  const result = []
  const add = (d) => {
    if (Math.abs(wrap(d.x - x)) < rx && Math.abs(d.z - z) < rz) result.push(d)
  }
  const j0 = Math.floor((z - rz - 430) / Z),
    j1 = Math.ceil((z + rz + 430) / Z)
  const i0 = Math.floor((x - rx - 515) / X),
    i1 = Math.ceil((x + rx + 515) / X)
  for (let j = j0; j <= j1; j++)
    for (let i = i0; i <= i1; i++) {
      if (Math.abs(j * Z - z) > rz + 430 || Math.abs(i * X - x) > rx + 515) continue
      for (const d of streetFleet(i, j)) if (!relocated.has(d.id)) add(d)
    }
  depot(x, z, rx, rz, add)
  quayFleet(x, z, rx, rz, (d) => {
    if (!relocated.has(d.id)) add(d)
  })
  besideAvenue(x, z, rx, rz, (d) => {
    if (!relocated.has(d.id)) add(d)
  })
  if (inBorough(x, z, Math.max(rx, rz))) for (const d of curbFleet()) if (!relocated.has(d.id)) add(d)
  for (const d of relocated.values()) if (d !== clear) add(d)
  return result
}
