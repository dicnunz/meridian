// The plan uses metres relative to a finished floor, u along the facade
// and v running from the back wall towards the street. Mirroring the plan
// has to move its collision volumes, seats and stairs along with the art.
import { X, Z, shift, wrap, ground, clamp, hash, mix, smooth } from './land.js'
import { housePaint } from './village.js'
import { address, plotSide } from './parcels.js'

export const lanes = [
  'Sycamore',
  'Ash',
  'Aspen',
  'Laurel',
  'Linden',
  'Maple',
  'Oak',
  'Hawthorn',
  'Sequoia',
  'Orchard',
  'Cedar',
  'Pear',
  'Birch',
  'Larch',
]
export const rise = 3.28,
  treads = 18,
  startStair = 2.407,
  endStair = -2.471,
  insideRail = 3.506
export const step = (startStair - endStair) / treads,
  stepHeight = rise / treads
export function residence(a) {
  const { style: k, x, z, side } = a
  const tall = housePaint(a).tall
  const hand = k & 16 ? -1 : 1
  const i = Math.round((x - shift(z)) / X),
    j = Math.round(z / Z)
  const row = Math.round((z - j * Z) / 44)
  const serial = ((i + 32) & 63) + 64 * (j + 32)
  const local = 2 * (row + 16) + (side > 0 ? 1 : 0)
  const id = serial * 128 + local
  const colour = Math.floor(hash(serial, local, 743) * 12)
  const number = Math.abs(row) * 2 - (side > 0 ? 1 : 0)
  const lane = Math.floor(hash(serial, row > 0 ? 1 : 0, 541) * lanes.length)
  return {
    ...a,
    floor: ground(wrap(x), z) + 0.51,
    hand,
    tall,
    id,
    serial,
    colour,
    number,
    lane,
    seed: Math.floor(hash(serial, local, 9258) * 1058954),
    name: number + ' ' + lanes[lane] + ' Lane',
  }
}
export function world(home, u, v) {
  // Leave x on the same turn as the floor mesh across the cylinder seam.
  return { x: home.x - home.side * v, z: home.z + home.side * home.hand * u }
}
export function position(home, x, z) {
  return { u: (z - home.z) * home.side * home.hand, v: wrap(home.x - x) * home.side }
}
export function houseAt(x, z, margin = 0) {
  const u = x - shift(z),
    i = Math.round(u / X),
    j = Math.round(z / Z),
    row = Math.round((z - j * Z) / 44)
  if (Math.abs(u - i * X) > 392 + margin) return null
  const d = plotSide(x, z, i, j, row)
  if (Math.abs(d) > 58 + margin || Math.abs(d) < 13 - margin) return null
  const plot = address(i, j, row, d > 0 ? 1 : -1)
  if (!plot || Math.abs(z - plot.z) > 5.56 + margin || Math.abs(x - plot.x) > 4.51 + margin) return null
  return residence(plot)
}
export function addressAt(p) {
  if (p.mode !== 'walk' || p.wet || p.deck) return null
  const home = houseAt(p.x, p.z, 0.113)
  return home && p.y > home.floor - 0.08 && p.y < home.floor + (home.tall ? 6.595 : 3.3) ? home : null
}
export function stairAmount(u, v) {
  if (u < insideRail || u > 5.51 || v < endStair - 0.025 || v > startStair) return -1
  return clamp((startStair - v) / (startStair - endStair))
}
export function walkingFloor(x, z, eye, low) {
  const h = houseAt(x, z)
  if (!h) return low
  const { u, v } = position(h, x, z)
  if (!h.tall) return Math.max(h.floor, low)
  const t = stairAmount(u, v)
  if (t >= 0) return h.floor + rise * t
  if (eye > h.floor + 2.981) return Math.max(low, h.floor + rise)
  return Math.max(h.floor, low)
}
export function storey(p) {
  const h = addressAt(p)
  if (!h?.tall) return 0
  const { u, v } = position(h, p.x, p.z)
  return stairAmount(u, v) < 0 && p.y - h.floor > 2.98 ? 1 : 0
}
export function inRoom(p) {
  const h = addressAt(p)
  if (!h) return
  const { u, v } = position(h, p.x, p.z)
  const level = p.y - h.floor > 3.24 ? 1 : 0
  return { h, u, v, level }
}
export function houseSeat(p) {
  const ctx = inRoom(p)
  if (!ctx) return null
  const { h, u, v, level } = ctx
  if (level || p.y > h.floor + 2.36) return null
  const entry = sofa(h)
  if (Math.abs(u - entry.u) > 1.77 || v > entry.v + 0.43 || v < entry.v - 1.96) return null
  const offset = clamp(u - entry.u, -0.91, 0.91)
  const spot = world(h, entry.u + offset, entry.v)
  const yaw = (h.side * Math.PI) / 2 - (h.tall ? Math.atan((offset * h.hand) / 6.084) : 0)
  return {
    c: { ...spot, floor: h.floor },
    spot: { x: 0, z: 0, h: 1.249, yaw, pitch: h.tall ? -0.094 : -0.153, sofa: true },
  }
}
export function sofa(h) {
  return { u: h.tall ? -3.096 : h.style & 4 ? 3.13 : -3.13, v: 2.38 }
}
export function control(p) {
  if (p.cafeSeat) return null
  const ctx = inRoom(p)
  if (!ctx) return null
  const { h, u, v, level } = ctx
  if (Math.abs(u + 1.251) < 0.939 && v > 2.612 && v < 4.313 && !level) return h
  if (level && Math.abs(u - 2.539) < 0.852 && v < -2.884) return h
  return null
}
const power = new Map()
export function light(home) {
  return power.get(home.id) ?? true
}
export function toggleLight(home) {
  const state = !light(home)
  power.set(home.id, state)
  return state
}
export function openFactor(home, p) {
  const { u, v } = position(home, p.x, p.z)
  const side = Math.abs(u)
  const distance = Math.hypot(1.717 * Math.max(0.0, side - 0.618), v - 4.482)
  const y = p.y - home.floor
  if (y > 3.07 || y < -0.18 || p.deck || p.cafeSeat || p.mode !== 'walk') return 0
  return 1 - smooth(1.017, 3.077, distance)
}
