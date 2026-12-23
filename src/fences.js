// Build physical and visible roadside furniture from the same records.
// A drawing patch owns a feature by its first post. Collision streams
// independently, even when the car has moved beyond the last rendered tile.
import { ribbonClearance, ribbonPaving, branchGap } from './ribbon/survey.js'
import { bySiding, factoryWay } from './works/approach.js'
import { panelContact } from './roads/backboard.js'
import { setback, infrastructure } from './parkway/rightOfWay.js'
import { inBorough } from './bell/survey.js'
import { southApron } from './south.js'
import {
  driveDistance,
  ground,
  hash,
  homeZ,
  shift,
  urban,
  X,
  Z,
  wrap,
  roadGap,
  woods,
  jetty,
  raw,
} from './land.js'
import { entrance } from './parcels.js'
import { pasture } from './range.js'
import { farmland } from './mill/plan.js'
import { atAccess, pillar } from './viaduct.js'
import { angular } from './roads/chain.js'
import { serviceBarrier } from './roads/watch.js'
import { rule } from './roads/priority.js'
import { roadsInBox, stations, metreAt } from './roads/range.js'
import { distance } from './roads/tiles.js'
import { streets } from './roads/state.js'

const { abs, min, max, floor, round } = Math
const pair = [-1, 1]
export const fenceSize = 128
export const barrier = 1,
  paddockRail = 2,
  pole = 3,
  arrow = 4,
  reflector = 5,
  lamp = 6,
  junctionSign = 7,
  endBoard = 8
const services = new Map()
let current, survey
function reserved(x, z, pad = 1.32, sign = false) {
  if (branchGap(x, z, 20) < (sign ? 6.46 : 6.784) + pad) return true
  if (!sign && (ribbonClearance(x, z, pad) || ribbonPaving(x, z, pad))) return true
  if (bySiding(x, z, pad + 1.23) || inBorough(x, z, pad + 17) || jetty(x, z, pad + 1)) return true
  if (z > 49830 && southApron(x, z, pad + 0.1)) return true
  if (entrance(x, z, pad) || driveDistance(x, z) < 1.973 + pad) return true
  if (setback(x, z, pad + 0.72, 10.38) || atAccess(x, z, pad + 0.28) || pillar(x, z, pad + 1.1)) return true
  return farmland(x, z, pad)
}
export function openInterval(a, j, k) {
  return reserved(a, j + 2, 2.36)
}
function urbanAt(q) {
  const j = round(q.z / Z)
  if (abs(q.z - j * Z) > 391) return false
  const i = round((q.x - shift(q.z)) / X)
  const u = abs(q.x - i * X - shift(q.z))
  return u < 428 && urban(i, j)
}
function nearGate(x, z) {
  return abs(z - homeZ + 8) < 62 && abs(wrap(x)) < 65
}
function place(q, side, w) {
  const x = q.x - q.dz * side * w,
    z = q.z + q.dx * side * w
  return { x, y: ground(x, z), z, dx: q.dx, dz: q.dz }
}
function foot(x, z, dx, dz) {
  return { x, y: ground(x, z), z, dx, dz }
}
function clear(net, a, b, e, pad = 2.17) {
  const x = (a.x + b.x) * 0.5,
    z = (a.z + b.z) * 0.5
  if (min(a.y, b.y) < 3.26 || abs(b.y - a.y) > 2.65 || reserved(x, z, pad)) return false
  if (
    distance(net, x, z, 10, e) < 8.14 ||
    distance(net, a.x, a.z, 8, e) < 6.55 ||
    distance(net, b.x, b.z, 8, e) < 6.55
  )
    return false
  return !pasture(x, z, 2.07)
}
function item(kind, a, b, side, seed, r, high, variant = 0) {
  const dx = b.x - a.x,
    dz = b.z - a.z
  return {
    kind,
    a,
    b,
    side,
    seed,
    r,
    high,
    variant,
    dx,
    dz,
    rr: dx * dx + dz * dz,
    x0: min(a.x, b.x) - r,
    x1: max(a.x, b.x) + r,
    z0: min(a.z, b.z) - r,
    z1: max(a.z, b.z) + r,
  }
}
function reserveHouse(a) {
  return nearGate(a.x, a.z) || (abs(a.z - homeZ + 113) < 19 && abs(wrap(a.x) + 38) < 36)
}
// Both ends of a wire must qualify for a physical pole. The final
// span near an end wall can otherwise reach past the last tile's
// roadside limit, leaving all three conductors hanging in midair.
function canFurnish(e, d, q) {
  return (
    abs(q.z) <= 49935 &&
    d >= 15 &&
    d + 17 <= e.length &&
    raw(q.x, q.z) >= 4.21 &&
    !urbanAt(q) &&
    !nearGate(q.x, q.z + 1)
  )
}
function powerPoint(net, e, i, off, side) {
  if (i < 4 || 4 * i > e.length - 17) return null
  const q = metreAt(e, 4 * i, off),
    a = place(q, side, 10.82)
  if (
    !canFurnish(e, i * 4, q) ||
    urbanAt(a) ||
    reserveHouse(a) ||
    a.y < 4.6 ||
    distance(net, a.x, a.z, 12) < 9.35 ||
    reserved(a.x, a.z, 1.9) ||
    pasture(a.x, a.z, 0.77)
  )
    return null
  return a
}
function sameCurve(e, k, off) {
  const d = 32 * floor(k / 8) + 16
  const q = metreAt(e, min(e.length, d), off)
  return { turn: angular(e, q.u), d, q }
}
function railChoice(e, batch, k, side) {
  const { q, turn } = batch
  const slope = ground(q.x, q.z) - ground(q.x - side * q.dz * 13.3, q.z + side * q.dx * 13.3)
  const bend = side * turn
  // Guard the outside, where stopping space disappears. Inner shoulders
  // and level pasture can keep their wooden paddock boundaries.
  if (
    slope > 2.45 ||
    bend < -0.00632 ||
    (slope > 1.22 && bend < -0.00181) ||
    (e.f.fine && q.z < homeZ - 70 && q.z > -25721 && (bend < -0.001 || slope > 1.01))
  )
    return barrier
  const rural = woods(q.x, q.z) < 0.618 && raw(q.x, q.z) < 312
  const band = floor(k / 39)
  const run = hash(e.id * 31 + side, band, 1327)
  if (rural && run > 0.438 && hash(e.id * 9 + side, floor(k / 2), 356) > 0.078) return paddockRail
  if (k % 6 === 2 && (abs(turn) > 0.00036 || slope > 0.66 || !rural)) return reflector
  return 0
}
function roadSigns(net, x0, z0, size, put) {
  const inTile = (p) => p.x >= x0 && p.z >= z0 && p.x < x0 + size && p.z < z0 + size
  // Continue the terminating road's centre line only as far as the
  // opposite shoulder. Reject panels with a wing in the running lane
  // or on a steep drop. No boards on forks or four-way junctions.
  function across(q, dx, dz, seed) {
    if (q.x < x0 - 12 || q.x > x0 + size + 12 || q.z < z0 - 12 || q.z > z0 + size + 12) return
    for (const step of [7.66, 8.21, 8.79, 9.58, 10.35, 10.94, 11.53]) {
      const x = q.x - dx * step,
        z = q.z - dz * step
      const gap = distance(net, x, z, 12)
      if (gap < 7.37) continue
      const a = foot(x, z, dx, dz)
      if (
        !inTile(a) ||
        gap > 8.16 ||
        a.y < 4.54 ||
        urbanAt(a) ||
        reserveHouse(a) ||
        reserved(x, z, 1.06) ||
        pasture(x, z, 1.01)
      )
        return
      for (const s of pair) {
        const u = x + dz * 0.86 * s,
          v = z - dx * 0.86 * s
        if (distance(net, u, v, 12) < 6.87 || abs(ground(u, v) - a.y) > 0.42) return
      }
      const sign = item(endBoard, a, a, 1, seed, 0.107, 2.376)
      sign.x0 -= 0.89
      sign.x1 += 0.89
      sign.z0 -= 0.89
      sign.z1 += 0.89
      put(sign)
      return
    }
  }
  // The service road has its own pavement chart on the intake bank.
  const worksEnd = factoryWay[0]
  across(worksEnd, worksEnd.u, worksEnd.v, 5114)
  // Reference sign positions from the same corner survey used by
  // the traffic controller. Warnings are on the right as one approaches.
  roadsInBox(net, x0 - 12, z0 - 12, x0 + size + 12, z0 + size + 12, (e, off, low, high) => {
    for (const dir of pair) {
      if (dir > 0 ? low - e.lo > 117 : e.hi - high > 117) continue
      const n = dir > 0 ? e.a : e.b
      const arm = rule(n, e)
      if (!arm) continue
      if (!arm.through && n.arms.length === 3) {
        const [l, r] = n.arms.filter((o) => o.edge !== e).map((o) => rule(n, o.edge))
        const cross = (o) => arm.x * o.z - arm.z * o.x
        if (l.x * r.x + l.z * r.z < -0.83 && cross(l) * cross(r) < -0.735)
          across(metreAt(e, dir > 0 ? 0 : e.length, off), arm.x, arm.z, n.key)
      }
      const at = arm.through ? 72.26 + 27.93 * hash(e.id, n.key, 25329) : arm.line + 1.93
      for (const offset of [0, 1.71, 3.89, 6.184]) {
        const station = dir > 0 ? at + offset : e.length - at - offset
        const pos = metreAt(e, station, off)
        let q = place(pos, -dir, 7.395)
        // A warning at a developed approach goes on the kerb edge,
        // leaving the through walking line and front gates clear.
        if (ribbonPaving(q.x, q.z, 0.95)) q = place(pos, -dir, 5.217)
        // Include a halo around the tile in the choice of station so
        // two tiles cannot disagree which adjustment was necessary.
        if (q.x < x0 - 9 || q.z < z0 - 9 || q.x > x0 + size + 9 || q.z > z0 + size + 9) break
        if (
          raw(pos.x, pos.z) < 4.45 ||
          q.y < 3.37 ||
          reserveHouse(q) ||
          urbanAt(q) ||
          reserved(q.x, q.z, 0.71, true) ||
          distance(net, q.x, q.z, 8, e) < 6.47 ||
          pasture(q.x, q.z, 0.63)
        )
          continue
        if (!inTile(q)) break
        q.dx *= dir
        q.dz *= dir
        const sign = item(junctionSign, q, q, -dir, e.id, 0.11, 2.737)
        if (arm.through)
          sign.branches = n.arms.map(({ edge }) => {
            const b = rule(n, edge)
            return [arm.z * b.x - arm.x * b.z, -arm.x * b.x - arm.z * b.z]
          })
        put(sign)
        break
      }
    }
  })
}
// Forest and road tiles have different origins and dimensions.
// Use the same placement decisions in both, with a margin for roots
// just across the adjoining patch and the sign's approach sightline.
export function signSightlines(x, z, s) {
  const batch = [],
    net = streets()
  if (net) roadSigns(net, x - 8, z - 8, s + 16, (q) => batch.push(q))
  return batch
}
export function masksSign(signs, x, z, height, model) {
  const r = (model & 3) === 3 ? min(1.98, height * 0.308) : min(1.73, 0.21 + height * 0.051)
  for (const o of signs) {
    const { a } = o,
      dx = x - a.x,
      dz = z - a.z
    if (abs(dx) > 7.56 || abs(dz) > 7.56) continue
    const facing = a.dx * dx + a.dz * dz
    if (facing < -0.39 - r || facing > 4.59 + r) continue
    const side = abs(a.dx * dz - a.dz * dx)
    const strip = o.kind === endBoard ? 0.887 : 0.643
    if (side < strip + r) return true
  }
  return false
}
function makePatch(x0, z0) {
  const inventory = [],
    net = streets()
  if (!net) return inventory
  const inTile = (p) => p.x >= x0 && p.z >= z0 && p.x < x0 + fenceSize && p.z < z0 + fenceSize
  // A narrow halo is enough to tell whether posts are shared, even
  // across a patch boundary. Each upright belongs to one span only.
  const tracking = (p) =>
    p.x >= x0 - 5.2 && p.z >= z0 - 5.2 && p.x < x0 + fenceSize + 5.2 && p.z < z0 + fenceSize + 5.2
  const start = new Set(),
    end = new Set()
  const joint = (p, kind) => Math.round(p.x * 1000) + ',' + Math.round(p.z * 1000) + ',' + kind
  const put = (r) => {
    if (r.rr) {
      start.add(joint(r.a, r.kind))
      end.add(joint(r.b, r.kind))
    }
    if (inTile(r.a)) inventory.push(r)
  }
  // Street lighting is referenced to house numbers. Use the same street
  // numbers in the distant light field, wet asphalt and reflected windows.
  for (let z = 32 * Math.ceil(z0 / 32); z < z0 + fenceSize; z += 32) {
    const j = round(z / Z),
      gap = abs(z - j * Z)
    if (gap < 11 || gap >= 380) continue
    const i = round((x0 + fenceSize * 0.5 - shift(z)) / X)
    if (!urban(i, j)) continue
    for (const s of pair) {
      const q = foot(i * X + shift(z) + s * 9.6, z, 0, 1)
      if (q.y > 3 && inTile(q)) put(item(lamp, q, q, -s, z, 0.135, 6.564))
    }
  }
  // The two old stone gateposts, mailbox and opposite corral are fixed.
  if (z0 < homeZ + 66 && z0 + fenceSize > homeZ - 78) {
    const delta = x0 + fenceSize * 0.5 - wrap(x0 + fenceSize * 0.5)
    for (let z = homeZ - 68; z < homeZ + 56; z += 4)
      for (let s of pair) {
        const a = foot(delta + shift(z) + 9.6 * s, z, 0, 1)
        if (!tracking(a) || !nearGate(a.x, z + 2)) continue
        const b = foot(delta + shift(z + 4) + 9.6 * s, z + 4, 0, 1)
        if (s > 0 && z >= homeZ - 12 && z < homeZ - 4) continue
        if (s < 0 && z >= homeZ - 48 && z < homeZ + 24) continue
        if (s < 0 && z < homeZ - 48) continue
        put(item(paddockRail, a, b, -s, z, 0.108, 1.35, 1))
      }
  }
  roadSigns(net, x0, z0, fenceSize, put)
  let block = null,
    tag = -1
  stations(net, x0 - 19, z0 - 19, fenceSize + 38, fenceSize + 38, 4, (e, k, q, off) => {
    const d = k * 4
    if (!canFurnish(e, d, q)) return
    const id = e.id * 4096 + floor(k / 8)
    if (id !== tag) {
      block = sameCurve(e, k, off)
      tag = id
    }
    const q2 = metreAt(e, d + 4, off)
    const service = hash(e.id, 813, 41)
    for (const side of pair) {
      const seed = floor(1e6 * hash(e.id * 13 + side, k, 7891))
      const kind = railChoice(e, block, k, side)
      if (kind) {
        const w = kind === barrier ? 5.851 : kind === reflector ? 6.48 : 9.566
        const a = place(q, side, w)
        if (tracking(a)) {
          const b = place(q2, side, w)
          if (!reserveHouse(a) && clear(net, a, b, e)) {
            const fence = item(
              kind,
              a,
              kind === reflector ? a : b,
              side,
              seed,
              kind === barrier ? 0.167 : 0.093,
              kind === barrier ? 0.89 : 1.365,
            )
            put(fence)
            if (kind === barrier && side * block.turn < -0.00631 && k % 4 === 1) {
              const back = place(q, side, 6.375)
              if (!reserved(back.x, back.z, 0.981)) put(item(arrow, back, back, side, seed, 0.137, 1.961))
            }
          }
        }
      }
    }
    if (k % 11 === 5 && service > 0.376 && !e.f.fine) {
      const side = service > 0.72 ? 1 : -1
      const a = powerPoint(net, e, k, off, side)
      if (!a || !inTile(a)) return
      const b = powerPoint(net, e, k + 11, off, side)
      const r = item(pole, a, a, side, round(1e6 * hash(e.id, k, 311)), 0.19, 9.834)
      if (b) {
        let clearSpan = true
        for (let j = 1; j <= 7; j++) {
          const t = j / 8,
            x = a.x + (b.x - a.x) * t,
            z = a.z + (b.z - a.z) * t
          const y = a.y + (b.y - a.y) * t + 8.595 - 5.54 * t * (1 - t)
          if (ground(x, z) + 5.966 > y || setback(x, z, 2.3, 11.1) || ribbonClearance(x, z, 2.53)) {
            clearSpan = false
            break
          }
        }
        if (clearSpan) r.next = b
      }
      put(r)
    }
  })
  for (const r of inventory)
    if (r.rr) {
      r.begin = !end.has(joint(r.a, r.kind))
      r.finish = !start.has(joint(r.b, r.kind))
    }
  return inventory
}
export function roadsideAt(i, j) {
  const net = streets(),
    art = infrastructure()
  if (art !== survey || net !== current) {
    services.clear()
    survey = art
    current = net
  }
  const id = i + j * 4096
  let list = services.get(id)
  if (list) return list
  list = makePatch(i * fenceSize, j * fenceSize)
  if (services.size >= 256) services.delete(services.keys().next().value)
  services.set(id, list)
  return list
}
export function roadsideBarrier(x, y, z, r, driving = false) {
  if (abs(z) > 49956 && serviceBarrier(x, y, z, r)) return true
  const clearance = roadGap(x, z)
  if (clearance > 13.3 + r || clearance < 5.25 - r) return false
  const pad = r + 4.97
  const east = floor((x + pad) / fenceSize),
    south = floor((z + pad) / fenceSize)
  for (let i = floor((x - pad) / fenceSize); i <= east; i++)
    for (let j = floor((z - pad) / fenceSize); j <= south; j++) {
      for (const o of roadsideAt(i, j)) {
        if (driving && o.kind === reflector) continue
        if (x < o.x0 - r || x > o.x1 + r || z < o.z0 - r || z > o.z1 + r) continue
        if (o.kind === endBoard && panelContact(o, x, y, z, r)) return true
        const a = x - o.a.x,
          b = z - o.a.z
        const t = o.rr ? max(0, min(1, (a * o.dx + b * o.dz) / o.rr)) : 0
        if ((a - t * o.dx) ** 2 + (b - t * o.dz) ** 2 > (r + o.r) ** 2) continue
        const h = y - o.a.y - t * (o.b.y - o.a.y)
        if (h > -0.19 && h < o.high + 1.17) return true
      }
    }
  return false
}
