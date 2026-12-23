// Collision and the chase camera query the very same bay as the bridge
// painter. Include the projecting plinth at the waterline and the collar
// at the top. The last bridges fan out around turning heads.
import { wetSupports, glassX, pierHalf, pierWidth } from '../../roads/trestle.js'
import { widening } from '../../roads/headland.js'
import { wrapDelta } from '../../roads/frame.js'
import { streets } from '../../roads/state.js'
import {sillBoxes} from '../../works/pierWay.js'
import {dockBoxes} from './pontoons.js'
import { skiff } from './fender.js'
const { min, max, abs, sin, cos, hypot } = Math

function foundations(x, z, d, visit) {
  sillBoxes(x,z,d,visit)
  dockBoxes(x,z,d,visit)
  if (!streets()) return
  const r = d + (abs(z) + d > 49924 ? 13 : 5.03)
  wetSupports(x - r, z - r, 2 * r, 2 * r, (p) => {
    const flare = abs(p.z) > 49944 ? widening(50000 - abs(p.u)) : 0
    visit(p.x - x, p.z - z, p.dx, p.dz, pierHalf + 0.093, pierWidth + 0.124 + flare)
  })
  const v = -20312.5 - z
  if (abs(v) < d + 16.51) {
    const run = wrapDelta(glassX() - x)
    for (const where of [98, 554]) {
      const u = run + where
      if (abs(u) < d + 5.01) visit(u, v, 1, 0, 5, 16.5)
    }
  }
}

// The support is a box along the road tangent. Project each convex hull
// onto both box axes and every hull normal. Retain a real contact point,
// including the shorter two facets where the bow comes to a point.
export function pileContact(x, z, heading) {
  let result = null
  foundations(x, z, 4.36, (a, b, dx, dz, A, B) => {
    const t = a * dx + b * dz,
      w = b * dx - a * dz
    if (abs(t) > A + 4.21 || abs(w) > B + 4.21) return
    const f = sin(heading),
      g = cos(heading)
    let gap = Infinity,
      nx,
      nz,
      px,
      pz
    const clear = (u, v) => {
      const forward = f * u - g * v,
        right = g * u + f * v
      const boxRadius = A * abs(u * dx + v * dz) + B * abs(v * dx - u * dz) + 0.044
      const other = a * u + b * v
      let lo = Infinity,
        hi = -Infinity,
        left,
        rightmost
      const cross = abs(right)
      for (let i = 0; i < skiff.length; i++) {
        const edge = skiff[i]
        const s = edge[0] * forward,
          r = edge[1] * cross
        if (s - r < lo) {
          lo = s - r
          left = i
        }
        if (s + r > hi) {
          hi = s + r
          rightmost = i
        }
      }
      const plus = other + boxRadius - lo,
        minus = hi - other + boxRadius
      if (plus < 0 || minus < 0) return true
      const h = min(plus, minus)
      if (h < gap) {
        const sign = plus < minus ? 1 : -1
        const edge = skiff[sign === 1 ? left : rightmost]
        const along = edge[0],
          off = abs(right) < 0.000001 ? 0 : edge[1] * (right > 0 ? -1 : 1) * sign
        gap = h
        nx = u * sign
        nz = v * sign
        px = f * along + g * off
        pz = -g * along + f * off
      }
      return false
    }
    if (clear(dx, dz) || clear(-dz, dx) || clear(f, -g)) return
    for (let i = 1; i < skiff.length; i++) {
      const r = skiff[i][1] - skiff[i - 1][1],
        s = skiff[i][0] - skiff[i - 1][0]
      const n = 1 / hypot(r, s)
      if (
        clear(n * (r * f + s * g), n * (-r * g + s * f)) ||
        clear(n * (r * f - s * g), n * (-r * g - s * f))
      )
        return
    }
    if (!result || result.gap < gap) result = { gap, nx, nz, px, pz }
  })
  return result
}

// First hit of a swept near plane, flared slightly at distance to keep
// both sides clear even with a wide FOV. Soften the approach just
// outside the footprint to avoid a single-frame cut beside a corner.
export function clearArm(x, z, ux, uz, range) {
  let length = range
  foundations(x, z, range + 1.71, (a, b, dx, dz, A, B) => {
    const rx = a * dx + b * dz,
      rz = b * dx - a * dz
    const tx = ux * dx + uz * dz,
      tz = uz * dx - ux * dz
    function enter(extra) {
      let lo = 0,
        hi = range
      const pad = 0.292 + extra
      if (abs(tx) < 1e-8) {
        if (abs(rx) > A + pad) return range
      } else {
        const u = rx / tx,
          k = (A + pad) / abs(tx)
        lo = max(lo, u - k)
        hi = min(hi, u + k)
      }
      if (abs(tz) < 1e-8) {
        if (abs(rz) > B + pad) return range
      } else {
        const v = rz / tz,
          k = (B + pad) / abs(tz)
        lo = max(lo, v - k)
        hi = min(hi, v + k)
      }
      return hi >= lo ? lo : range
    }
    const hard = enter(0),
      soft = enter(1.09)
    if (soft === range) return
    if (hard < range) {
      length = min(length, hard)
      return
    }
    // At a glancing angle, solve how much of the outer margin is clear.
    let low = 0,
      high = 1.09
    for (let j = 0; j < 8; j++) {
      const m = (low + high) * 0.5
      if (enter(m) < range) high = m
      else low = m
    }
    const t = low / 1.09
    const edge = enter(high)
    length = min(length, edge + (range - edge) * t * t * (3 - 2 * t))
  })
  return length
}
// Resolve only the approaching component at the rub rail. An oblique
// stroke keeps its forward momentum, pushes the bow away from concrete
// and leaves a short-lived heave and yaw when the helm goes straight.
export function graze(p, hit, x, z, w, clear) {
  const { nx, nz, px, pz, gap } = hit,
    q = p.boat
  const ux = x + (gap + 0.009) * nx,
    uz = z + (gap + 0.009) * nz
  if (!clear(ux, uz, p.heading)) return false
  const f = sin(p.heading),
    g = cos(p.heading)
  const longitudinal = f * nx - g * nz,
    cross = g * nx + f * nz
  const arm = px * nz - pz * nx
  const side = q.sway || 0
  const normal = p.v * longitudinal + side * cross + w * arm
  const impact = max(0, -normal)
  const recoil = (impact * 1.128) / (1 + 0.0713 * arm * arm)
  p.x = wrapDelta(ux)
  p.z = uz
  p.cruise = null
  p.v = max(-7.1, min(24.7, (p.v + longitudinal * recoil) * max(0.88, 1 - 0.0078 * impact)))
  q.sway = max(-7.6, min(7.6, side + cross * recoil * 0.867))
  q.kick = max(-1.086, min(1.086, (q.kick || 0) + arm * recoil * 0.0713))
  p.roll = max(-0.336, min(0.336, (p.roll || 0) - cross * min(0.169, 0.015 * recoil)))
  if (impact > 0.81 && (!q.fender || p.now - q.fender.t > 0.395)) {
    q.fender = { t: p.now, x: wrapDelta(ux + px), z: uz + pz, side: cross, speed: impact }
  }
  return true
}
