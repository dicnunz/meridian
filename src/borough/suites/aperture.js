import { lerp } from '../axis.js'
import { stonework as S } from '../panel.js'
import { housePlan } from './census.js'

// Split a façade chart about a real opening. Keep the original UVs,
// including upper storeys sharing a chart, and interpolate the sky
// exposure exactly at each new corner. The cut is in the shadow pass too.
function cut(B, a, b, low, high, u0, u1, v0, v1, k, left, right, sill, lintel) {
  const line = (v, w, t) => v + (w - v) * t
  const at = (u) => lerp(b, a, u)
  const h = (y) => Math.max(0, Math.min(1, (y - low) / (high - low)))
  const u = (t) => line(u0, u1, t),
    v = (t) => line(v0, v1, t)
  const p = (x, y) => line(line(k[0], k[1], x), line(k[3], k[2], x), y)
  function piece(i, j, d, e) {
    if (j - i < 1e-6 || e - d < 1e-6) return
    B.span(at(j), at(i), line(low, high, d), line(low, high, e), u(i), u(j), v(d), v(e), [
      p(i, d),
      p(j, d),
      p(j, e),
      p(i, e),
    ])
  }
  piece(0, left, 0, 1)
  piece(right, 1, 0, 1)
  piece(left, right, 0, h(sill))
  piece(left, right, h(lintel), 1)
}

// Only a pair of extra triangles at either end of each house. The
// outside face stands in for the room until its full model is active.
function face(B, r, a, b, low, high, left, right, front) {
  const key = B.key
  B.key = r.trade + 1
  const { windowWidth, sill, windowTop } = housePlan
  B.stamp(
    front ? S.gardenPane : S.gardenDoor,
    front ? 0x40403d : r.paint,
    0xa38d60,
    windowWidth / 6,
    (windowTop - sill) * 0.5,
  )
  B.span(
    lerp(b, a, right),
    lerp(b, a, left),
    low,
    high,
    0,
    front ? 6 : 1,
    0,
    front ? 2 : 1,
    [0.71, 0.71, 0.81, 0.81],
  )
  B.key = key
}

export function rearDoor(B, b, q, r) {
  const { gateWidth, gateTop } = housePlan
  const half = (gateWidth * 0.5) / r.alignment
  const l = (r.distance - half) / q.w,
    h = (r.distance + half) / q.w
  const y = r.bottom + gateTop
  B.stamp(q.counter, b.paint.ground, b.paint.trim, q.shopWidth, b.lobby)
  cut(B, q.a, q.b, b.base, b.base + b.lobby, 0, q.n, 0, 1, q.exposure, l, h, b.base, y)
  face(B, r, q.a, q.b, b.base, y, l, h, false)
}

export function pictureWindow(B, r, q, a, v, w, jy, ey, n, j, end, k) {
  const { windowWidth, windowTop, sill } = housePlan
  const l = 0.5 - (0.5 * windowWidth) / w,
    h = 1 - l
  if (q.i !== r.face || jy >= r.top + windowTop || ey <= r.top + sill) return false
  cut(B, a, v, jy, ey, 0, n, j + 1, end + 1, k, l, h, r.top + sill, r.top + windowTop)
  if (jy <= r.top + sill) face(B, r, a, v, r.top + sill, r.top + windowTop, l, h, true)
  return true
}
