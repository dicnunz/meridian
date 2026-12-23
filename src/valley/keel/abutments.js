// Collision and the chase camera query the very same bay as the bridge
// painter. Include the projecting plinth at the waterline and the collar
// at the top. The last bridges fan out around turning heads.
import { wetSupports, glassX, pierHalf, pierWidth } from '../../roads/trestle.js'
import { widening } from '../../roads/headland.js'
import { wrapDelta } from '../../roads/frame.js'
import { streets } from '../../roads/state.js'
import { sillBoxes } from '../../works/pierWay.js'
import { dockBoxes } from './pontoons.js'
import { skiff } from './fender.js'
const { min, max, abs, sin, cos, hypot } = Math

function foundations(x, z, d, visit, lens = false) {
  sillBoxes(x, z, d, visit)
  dockBoxes(x, z, d, visit, lens)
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

// First hit of a swept near plane. For a camera on a long arm an
// ordinary ray/box hit goes to infinity as the pan becomes tangential.
// For each station s along the arm, limit the length to s + k*d(s)
// where d is clearance from the local box in the max norm. This keeps
// the full hard stop wherever d=0 and makes a graze continuous on
// either side of it. The minimum of their upper envelope is attained
// at an intersection or at zero. No time or frame history.
export function clearArm(x, z, ux, uz, range, y = 0, grade = 0) {
  let length = range
  foundations(
    x,
    z,
    range + 0.72,
    (a, b, dx, dz, A, B, top = Infinity) => {
      const rx = a * dx + b * dz,
        rz = b * dx - a * dz
      const tx = ux * dx + uz * dz,
        tz = uz * dx - ux * dz
      const X = A + 0.292,
        Z = B + 0.292
      const lift = top < Infinity && grade > 0
      const height = lift ? y - top - 0.211 : -1
      const hx = abs(rx) - X,
        hz = abs(rz) - Z
      if (hx >= length || hz >= length) return
      // Work in arm-length units. At a steep tilt, a metre of motion
      // along the water otherwise moves the lens several metres in Y.
      const k = 6.986 / hypot(1, max(0, grade - 0.34))
      function test(s) {
        if (!(s >= 0 && s < length)) return
        length = min(
          length,
          s + k * max(0, abs(rx - tx * s) - X, abs(rz - tz * s) - Z, lift ? height + grade * s : 0),
        )
      }
      test(0)
      if (lift) {
        test(-height / grade)
        test((rx - X - height) / (grade + tx))
        test((-rx - X - height) / (grade - tx))
        test((rz - Z - height) / (grade + tz))
        test((-rz - Z - height) / (grade - tz))
      }
      if (tx !== 0) {
        test((rx + X) / tx)
        test((rx - X) / tx)
      }
      if (tz !== 0) {
        test((rz + Z) / tz)
        test((rz - Z) / tz)
      }
      const slope = tx - tz,
        cross = tx + tz
      if (slope !== 0) {
        test((rx - rz - X + Z) / slope)
        test((rx - rz + X - Z) / slope)
      }
      if (cross !== 0) {
        test((rx + rz - X + Z) / cross)
        test((rx + rz + X - Z) / cross)
      }
    },
    grade > 0,
  )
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
