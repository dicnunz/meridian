import { bell } from '../../bell/survey.js'
import { R, clamp, mod, mix, smooth } from '../../land.js'
import { coachHeight, headAt, trackSpeed } from '../../transit.js'
import { supportX, rings } from '../../viaduct.js'
import { atRail, headway, tramAt } from '../line.js'
import { serviceClock } from '../timing.js'
import { dawn, scopeBases } from './design.js'
const { sin, cos, atan2, hypot, abs, round } = Math

// Survey marks on the same cylinder as the buildings. The projection
// preserves the apparent rise of a distant township above the water.
export const observations = [
  [
    ['Glass Exchange', -1, 0, 61, 20.3],
    ['The Quays', -1119, -74, 36, 9.1],
    ['Lakeside Line', -21.34, -132, 46, 13.75, 'tram'],
  ],
  [
    ['Copper Crown', 278, -149, 199, 25.2],
    ['Lily Hill', -411, -409, 64, 12.8],
    ['North Common', -7, -596, 76, 13],
  ],
  [
    ['South lantern', 286, 185, 183, 17],
    ['South Gardens', 12, 345, 95, 15],
    ['Sierra Line', 1472, 2774, 1048, 5.57, 'train'],
  ],
  [
    ['Mirror Lake', 4420, 2773, 642, 23.5],
    ['Museum Hill', 396, 138, 86, 13.28],
    ['Observatory Park', 481, -171, 50, 22.1],
  ],
]
export function eyepiece(p) {
  if (p.deck !== dawn || p.mode !== 'walk' || p.lift || p.scope || p.cafeSeat) return
  for (let i = 0; i < scopeBases.length; i++) {
    const [x, z] = scopeBases[i]
    if (hypot(p.x - bell.x - x, p.z - bell.z - z) < 1.942) return i
  }
}
function aim(p, a, b, h) {
  const theta = (a - (p.x - bell.x)) / R
  const r = R - h
  const dx = r * sin(theta),
    dy = h - p.y + 2 * r * sin(theta * 0.5) ** 2,
    dz = b - (p.z - bell.z)
  p.yaw = atan2(dx, -dz)
  p.pitch = atan2(dy, hypot(dx, dz))
  p.scope.range = round(hypot(dx, dy, dz))
}
export function panorama(p) {
  const s = p.scope
  if (!s?.tracking) return
  if (s.tracking === 'tram') {
    // A long look at each departure, then an unhurried pan back
    // as the bell car turns the corner towards Glass Market.
    const t = serviceClock(p.now)
    const phase = mod(t - 22.55, headway) + 22.55
    const active = tramAt(phase)
    const [x, z] = atRail(active.s).p
    const next = atRail(tramAt(phase - headway).s).p
    const f = smooth(67.53, 22.55 + headway, phase)
    aim(p, mix(x, next[0], f), mix(z, next[1], f), 46.113)
    s.label = f > 0 ? 'North Gate' : active.dwell ? 'North Gate · doors' : 'Lakeside Line'
  } else {
    const station = supportX(-4)
    const x = headAt(station, -1, p.now) + 156
    const offset = x - station
    const lead = 1 - smooth(3174, 5518, abs(offset))
    const look = station + lead * offset
    s.railAim = look
    s.railHead = x - 156
    aim(p, look - bell.x, rings[2] - 23 - bell.z, coachHeight + 3.46)
    const vin = mod(offset - 156 - 36, Math.PI * R * 0.25) / trackSpeed
    s.label = offset >= -191 && offset <= 194 ? 'Sierra · crossing' : 'Sierra · ' + Math.ceil(vin) + ' s'
  }
}
export function setView(p, index, fov) {
  const s = p.scope
  const [label, x, z, h, field, tracking] = observations[s.mount][index]
  s.label = label
  s.index = index
  s.tracking = tracking
  p.zoom = clamp(fov / field, 1, 16)
  if (tracking) panorama(p)
  else aim(p, x, z, h)
}
export function lookOut(p, mount, fov) {
  const { x, y, z, yaw, pitch, zoom } = p
  p.scope = { back: { x, y, z, yaw, pitch, zoom }, dawn: true, mount }
  const [u, v, t] = scopeBases[mount]
  // Start the clear aperture beyond the coping. Otherwise the rail
  // can hide a street when looking steeply down a diagonal.
  const extension = [1.66, 2.187, 2.51, 1.663][mount]
  Object.assign(p, {
    x: bell.x + u + sin(t) * extension,
    y: dawn.top + 1.952,
    z: bell.z + v - cos(t) * extension,
    vx: 0,
    vy: 0,
    vz: 0,
    v: 0,
    bob: 0,
    roll: 0,
  })
  setView(p, 0, fov)
}
