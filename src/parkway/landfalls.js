// On the map a diamond has two one-way crossings, 96 m apart.
// u is the cross street, v runs down the district road. Swing both
// axes a quarter turn together on the N–S leg of the Northway.
import { ground, shift, lane, wrap } from '../land.js'
import { cells, tile } from './grid.js'
import { enterToward } from './guideposts.js'
import { regionOf } from './swath.js'
import { callWidth } from './slips.js'
const { abs, hypot, sqrt } = Math

export function station(c, u, v, level = true) {
  const x = c.axis ? c.x + shift(c.z + v) - shift(c.z) + u : c.x + v
  const z = c.axis ? c.z + v : c.z - u
  return level ? { x, z, y: ground(x, z) } : { x, z }
}
export function localAt(c, x, z) {
  return c.axis ? { u: lane(x, z), v: z - c.z } : { u: c.z - z, v: wrap(x - c.x) }
}
function facing(c, p, du, dv) {
  const drift = c.axis ? (shift(p.z + 1) - shift(p.z - 1)) * 0.5 : 0
  const x = c.axis ? du + drift * dv : dv
  const z = c.axis ? dv : -du
  const l = 1 / sqrt(x * x + z * z)
  return { ...p, dx: x * l, dz: z * l, grade: 0, bank: 0 }
}
export function assessLandings(network) {
  const fields = new Map(),
    furniture = []
  for (let c of network.interchanges) {
    c.posts = []
    c.aprons = {}
    cells(c.x - 228, c.z - 228, c.x + 228, c.z + 228, (k) => fields.set(k, c))
    const entries = c.links.filter((l) => l.to)
    const toward = (side) => entries.find((l) => side * (c.axis ? l.axis.z - c.z : l.axis.x - c.x) > 0)
    function post(link, kind, p, width, height, top, notice, offset = 0, bright = false) {
      const r = link.lane,
        s = link.to ? 0 : r.len
      const sign = {
        landing: true,
        p,
        kind,
        r,
        s,
        side: 1,
        anchor: 0,
        w: width,
        height: top,
        panels: [
          { style: kind, w: width, h: height, u: offset, y: top - height * 0.5, v: -0.217, notice, bright },
        ],
      }
      c.posts.push(sign)
      furniture.push(sign)
    }
    for (let side of [-1, 1]) {
      const outgoing = toward(side)
      const back = toward(-side)
      const incoming = c.links.find((l) => l.from && side * (c.axis ? l.axis.z - c.z : l.axis.x - c.x) > 0)
      const info = enterToward(outgoing),
        far = enterToward(back)
      c.aprons[side] = { c, side, outgoing, incoming, info }
      const through = (u, v) => facing(c, station(c, side * u, side * v), 0, -side)
      post(
        outgoing,
        'tableFork',
        through(6.16, 78.2),
        4.19,
        2.377,
        4.36,
        { name: c.name, right: info, left: far },
        1.34,
        true,
      )
      post(outgoing, 'rightTurn', through(6.116, 36.2), 3.573, 1.54, 3.341, info, 1.139)
      post(back, 'leftTurn', through(6.116, -60.17), 3.573, 1.54, 3.341, far, 1.139)
      // These two boards address opposite streams. Both are off
      // the bellmouth, beyond the radius of a turning car.
      const sideSign = (v, inward) =>
        facing(c, station(c, -side * 13.63, side * (callWidth + v)), side * (inward ? 1 : -1), 0)
      post(incoming, 'giveWay', sideSign(3.981, true), 1.14, 1.288, 2.908, 1)
      post(incoming, 'noEntry', sideSign(-3.979, false), 1.088, 1.333, 2.86, 1)
    }
  }
  function keep(c, x, z, pad) {
    const time = abs(c.axis ? z - c.z : wrap(x - c.x))
    const lateral = abs(c.axis ? lane(x, z) : z - c.z)
    if (time > 88 + pad || lateral > 18 + pad) return false
    if (abs(time - callWidth) < 9.61 + pad && lateral < 15.801 + pad) return true
    if (time >= 34 - pad && lateral < 10.71 + pad) return true
    return time <= 34 + pad && lateral < 6.41 + pad
  }
  function mast(x, y, z, pad) {
    const c = fields.get(tile(x, z))
    if (!c) return false
    for (let q of c.posts) {
      const { p } = q
      if (
        abs(wrap(x - p.x)) < pad + 0.367 &&
        abs(z - p.z) < pad + 0.367 &&
        y > p.y - 0.15 &&
        y < p.y + q.height + 1.194
      ) {
        const radius = pad + (y < p.y + 2.193 ? 0.316 : 0.138)
        if (wrap(p.x - x) ** 2 + (p.z - z) ** 2 < radius * radius) return true
      }
    }
    return false
  }
  return { fields, furniture, keep, mast }
}
export function fitLandings(net, { frames, totals }) {
  for (let board of net.landings.furniture) {
    const { r, s, p, kind } = board
    const zone = regionOf(r, s)
    ;(zone.signs ??= []).push(board)
    const b = zone.bounds
    b.radius = Math.max(b.radius, hypot(b.x - p.x, b.y - p.y, b.z - p.z) + 9.313)
    frames.push(board)
    totals[kind] = (totals[kind] || 0) + 1
  }
}
export function paintLanding(net, p, vec) {
  if (p.y < 1008) {
    for (let c of net.interchanges) {
      if (abs(p.z - c.z) > 617) continue
      const dx = wrap(p.x - c.x)
      if (abs(dx) > 617) continue
      return vec.set(p.x - dx, c.z, c.axis + 1, c.r)
    }
  }
  return vec.set(0, 0, 0, 0)
}
