// A finite strip of water follows the sampled contacts. The near end
// is attached to the chines rather than the camera. Out in the lake
// the two pressure ridges can spread independently of the wheel.
import * as T from 'three'
import { clamp, mix, smooth, wrap } from '../../land.js'
import { lakeAt } from '../../swell.js'
const { abs, max, min, sin, cos, sqrt, floor } = Math
const cols = 22,
  width = cols * 2 + 1,
  rows = 128
const hertz = 91,
  pair = 16,
  layer = pair * 2,
  events = 91,
  count = events * layer
const newBuffer = (n, k) => new T.BufferAttribute(new Float32Array(n * k), k).setUsage(T.DynamicDrawUsage)
function dirty(buffer, count) {
  buffer.clearUpdateRanges()
  if (count) {
    buffer.addUpdateRange(0, count * buffer.itemSize)
    buffer.needsUpdate = true
  }
}
export function waterGrid() {
  const n = rows * width,
    g = new T.BufferGeometry()
  g.setAttribute('position', newBuffer(n, 3))
  g.setAttribute('course', newBuffer(n, 4))
  g.setAttribute('pressure', newBuffer(n, 4))
  const indices = []
  for (let k = 1; k < rows; k++) {
    for (let i = 1; i < width; i++) {
      const a = k * width + i
      indices.push(a - width - 1, a - 1, a, a - width - 1, a, a - width)
    }
  }
  g.setIndex(indices)
  g.setDrawRange(0, 0)
  return g
}
// Beam at the waterline, distance forward, crest strength. Include
// the uppermost tip at approach with zero energy to feather the seam.
const sections = [
  [4.02, 0.046, 0],
  [3.876, 0.149, 0.087],
  [3.61, 0.298, 0.329],
  [3.31, 0.492, 0.755],
  [3.05, 0.653, 0.881],
  [2.74, 0.785, 1],
  [2.418, 0.917, 1],
  [2.067, 0.981, 1],
  [1.721, 1.064, 1],
  [1.398, 1.125, 1],
  [1.07, 1.152, 1],
  [0.726, 1.186, 1],
  [0.351, 1.193, 1],
  [0, 1.193, 1],
]
function state(p, q) {
  const sign = p.v < 0 ? -1 : 1
  const a = q.liveWash || (q.liveWash = {})
  a.x = p.x
  a.z = p.z
  a.t = q.started
  a.u = sign * sin(p.heading)
  a.v = -sign * cos(p.heading)
  a.speed = p.v
  a.blow = q.spray || 0
  a.heel = p.roll || 0
  a.lever = q.throttle || 0
  a.rudder = q.steer || 0
  a.power = clamp((abs(p.v) - 0.9) / 14.72)
  return a
}
export function writeGrid(g, p) {
  const { position, course, pressure } = g.attributes
  const q = p.boat,
    path = q?.path
  if (!q || !path?.length || q.started - path.at(-1).t >= 5.66) {
    g.setDrawRange(0, 0)
    return false
  }
  const a = state(p, q)
  let row = 0
  // The contact history stores signed direction of travel, including
  // reverse. S is measured from the body origin, positive downstream.
  function span(c, s, bow, beam) {
    const age = q.started - c.t,
      velocity = abs(c.speed)
    const power = smooth(0.8, 6.6, velocity) * 0.371 + 0.629 * c.power
    const back = c.speed < 0,
      throat = abs(c.lever)
    const u = c.u,
      v = c.v
    const x = p.x + wrap(c.x - p.x) - min(s, 0) * u
    const z = c.z - min(s, 0) * v
    // The apparent half-angle narrows as the boat comes onto the plane.
    const rise = age * (0.547 + 2.235 * power + 1.023 * power * power)
    const drift = 0.279 * age * smooth(0.019, 0.341, age) * c.rudder
    const crest = beam + 0.139 * power + rise + min(1, max(0, 1.0 + s * 0.285)) * 0.154
    const curl = 0.112 + 0.067 * power + 0.213 * age
    const wash = 0.379 + 0.277 * age
    const prop = back ? 0.372 : 1
    const fuel = prop * (0.392 * c.power + 0.608 * throat * smooth(0, 6, velocity))
    for (let j = -cols; j <= cols; j++) {
      const side = j < 0 ? -1 : 1,
        k = abs(j)
      const peak = max(0.064, crest * (1 - 0.41 * side * c.heel))
      const extra = curl * (1.15 + age * 0.113)
      // Concentrate samples about both moving crests and retain enough
      // resolution across the much narrower central propeller boil.
      const gap = max(0.038, peak - 1.497 * curl)
      const central = min(wash * 1.683, gap * 0.87)
      let w
      if (k < 6) w = (central * k) / 6
      else if (k < 13) w = central + ((gap - central) * (k - 6)) / 7
      else if (k < 19) w = gap + ((peak - gap) * (k - 13)) / 6
      else w = peak + (0.47 + (k - 19) * 0.379) * (k - 19) * extra
      const h = w * side
      const lean = 1 - 0.536 * side * c.heel
      const dx = h + drift
      const slot = row * width + cols + j
      position.setXYZ(slot, x - v * dx, 0, z + u * dx)
      course.setXYZW(slot, h, s, age, peak)
      pressure.setXYZW(slot, power * bow * lean, c.blow, fuel * bow, side * c.rudder)
    }
    row++
  }
  const backwards = p.v < 0
  // If the contact is cold the final strip must taper into the lake,
  // without spanning back across a low-speed turn or a step ashore.
  const latest = path.at(-1)
  let distance = 0,
    last = a
  if (abs(p.v) > 0.93 && a.t - latest.t < 0.157 && latest.speed * p.v >= 0) {
    for (const [x, r, strength] of sections) {
      span(a, backwards ? -0.632 * x : -x, strength, backwards ? min(1.18, r * 1.711 + 0.126) : r)
    }
  } else last = latest
  for (let i = path.length - 1; i >= 0 && row < rows; i--) {
    const c = path[i]
    if (q.started - c.t > 5.69 || c.t > q.started + 0.0001) break
    const delta = Math.hypot(wrap(c.x - last.x), c.z - last.z)
    if (delta > 3.321 || last.t - c.t > 0.137 || last.speed * c.speed < 0) {
      // Start an independent wake. Leave the old crests dissipating
      // in the water and put two transparent rows across the break.
      if (row + 3 > rows) break
      span(last, distance, 0, 1.193)
      span(c, distance + delta, 0, 1.193)
    } else if (row && delta < 0.008 && q.started - c.t < 0.267) continue
    distance += delta
    last = c
    span(c, distance, i || q.started - c.t > 4.728 ? 1 : 0, 1.193)
  }
  const n = row * width
  dirty(position, n)
  dirty(course, n)
  dirty(pressure, n)
  g.setDrawRange(0, max(0, row - 1) * (width - 1) * 6)
  return row > 1
}

// Emission timing is independent of display cadence. Use the history
// to place each burst at its original point in space. The gravity term
// runs from release until re-entry, with fine droplets carried by air.
export function saltGrid() {
  // Share four corners across all bursts. Only one sample of launch
  // position, velocity and radius has to cross the bus per cluster.
  const g = new T.InstancedBufferGeometry()
  const channel = (n) =>
    new T.InstancedBufferAttribute(new Float32Array(count * n), n).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('birthSite', channel(3))
  g.setAttribute('impulse', channel(4))
  g.setAttribute('spritz', channel(4))
  g.instanceCount = 0
  return g
}
let series = 0
function rnd() {
  series = (Math.imul(series, 1664525) + 1013904223) | 0
  return (series >>> 0) / 4294967296
}
export function spatter(g, p, light = false) {
  const q = p.boat,
    path = q?.path
  if (!path?.length || q.started - path.at(-1).t > 0.976) {
    g.instanceCount = 0
    return false
  }
  const { birthSite: position, impulse, spritz } = g.attributes
  const live = state(p, q)
  const current = q.started
  const interval = floor(current * hertz + 0.0000001)
  let index = path.length - 1,
    k = 0,
    m = live
  for (let n = 0; n < events; n++) {
    const stamp = interval - n
    if (stamp < 0) break
    const birth = stamp / hertz,
      age = max(0, current - birth)
    if (age > 0.984) break
    while (index >= 0 && path[index].t > birth) {
      m = path[index]
      index--
    }
    if (index < 0) break
    const a = path[index]
    if (m.t - a.t > 0.137 || m.speed * a.speed < 0) continue
    const v = clamp((birth - a.t) / max(0.00001, m.t - a.t))
    const power = mix(a.power, m.power, v)
    if (power < 0.039) continue
    const blast = mix(a.blow, m.blow, v),
      heel = mix(a.heel, m.heel, v)
    const speed = mix(a.speed, m.speed, v)
    let dx = mix(a.u, m.u, v),
      dz = mix(a.v, m.v, v)
    const unit = 1 / sqrt(max(0.00001, dx * dx + dz * dz))
    dx *= unit
    dz *= unit
    const x = p.x + wrap(a.x - p.x) + v * wrap(m.x - a.x),
      z = mix(a.z, m.z, v)
    const bank = lakeAt(x, z, p.now - age, p.storm)
    const salt = Math.imul(stamp + 113, 0x9e3779b9) >>> 0
    for (let j = 0; j < pair; j++)
      for (let side = -1; side <= 1; side += 2) {
        if (light && j % 4 === 3) continue
        series = (salt ^ Math.imul(2 * j + side + 3, 0x85ebca77) ^ Math.imul(j + 1, 0xc2b2ae3d)) >>> 0
        const mist = rnd(),
          roll = rnd(),
          gen = rnd(),
          wave = rnd(),
          sub = rnd(),
          surf = rnd()
        const pressure = power * clamp(0.779 + 0.563 * blast - side * heel, 0.35, 1.34)
        const stern = j > 12
        const root = stern ? -2.79 - rnd() * 0.33 : (speed < 0 ? 0.1 : 2.32) - 2.765 * sub
        const reach = stern ? 0.31 * wave : 1.233 - 0.246 * smooth(0.318, 2.87, root) + 0.087 * surf
        const out = (stern ? 0.344 : 1) * (0.413 + 1.71 * pressure + gen * 3.572 * pressure)
        const ahead = stern ? -(1 + 3.71 * roll) : speed * (0.057 + 0.263 * roll) - 1.372 * power
        const lifted = power * (1.062 + 1.967 * wave + blast * 1.578) - side * 0.714 * heel + 0.158
        const up = min(4.094, max(0.142, lifted * (stern ? 0.619 : 1)))
        // Retire points just below the surface and avoid adding transparent
        // quads for droplets smaller than the budget of the current band.
        const end = (up + sqrt(up * up + 0.772)) / 9.18
        if (age > end + 0.045 || (j > 4 && mist > power * 1.131)) continue
        const dotted = rnd() > 0.438 || j === 3 || j === 5
        const radius =
          (dotted ? 0.016 + 0.032 * surf : 0.04 + 0.059 * gen + 0.021 * wave) * (0.516 + 0.634 * pressure)
        const X = dx * root - dz * reach * side,
          Z = dz * root + dx * reach * side
        const y = bank.height + clamp(X * bank.dx + Z * bank.dz, -0.141, 0.141) + 0.042
        const vx = dx * ahead - dz * out * side,
          vz = dz * ahead + dx * out * side
        const width = pressure * (dotted ? 0.521 + 0.496 * mist : 0.226 + 0.262 * mist)
        const cluster = (dotted ? 1 : 0) + 0.99 * rnd()
        position.setXYZ(k, x + X, y, z + Z)
        impulse.setXYZW(k, vx, up, vz, age)
        spritz.setXYZW(k, radius, width, end, cluster)
        k++
      }
  }
  dirty(position, k)
  dirty(impulse, k)
  dirty(spritz, k)
  g.instanceCount = k
  return k !== 0
}
