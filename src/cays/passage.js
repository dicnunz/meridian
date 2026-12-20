// Keep the collision boxes on the same clock as the visible boats.
// A skiff retains the right of way. Both ferries ease off together,
// so the interlocking at Pilot Channel holds across interruptions.
import { sailing, fleetPeriod } from './crossing.js'
import { harbour, local } from './book.js'
const { abs, max, min, sqrt } = Math
export const transit = [sailing(0, 0), sailing(1, 0)]
const foresight = [{}, {}]
let active = false
export const passageTime = (p, t = p.now) =>
  p.pastime?.kind === 'ferry' ? p.pastime.sea.timecode : t + (p.wakeClock || 0)
export function shipAt(x, z, r = 0) {
  if (!active || (abs(z + 124.5) > 31 + r && abs(x + 82.5) > 31 + r)) return
  for (let q of transit) if (abs(x - q.x) < q.w + r && abs(z - q.z) < q.d + r) return q
}
export function locate(t) {
  for (let i = 0; i < 2; i++) sailing(i, t, transit[i])
  active = true
  return transit
}
function gap(q, x, z) {
  const u = max(0, abs(x - q.x) - q.w),
    v = max(0, abs(z - q.z) - q.d)
  return sqrt(u * u + v * v)
}
export function giveWater(p, t, dt) {
  const x = p.x - harbour.x,
    z = p.z - harbour.z
  const r = p.mode === 'boat' ? 5.063 : p.dive || p.wet ? 1.616 : 1.448
  let f = 1
  for (let i = 0; i < 2; i++) {
    const line = transit[i]
    const d = gap(line, x, z) - r
    if (d > 26) continue
    const close = gap(sailing(i, t + 0.163, foresight[i]), x, z) - r
    if (close >= d) continue
    const rate = (d - close) / 0.163
    const caution = (d - 0.13) / (0.518 + 1.421 * rate)
    f = min(f, max(0, caution), max(0, (d - 0.13) / (dt * max(1, rate))))
  }
  return f
}
export function waterTraffic(p, dt = 0) {
  if (!local(p.x, p.z, 196) || p.y > 291) return
  const now = passageTime(p),
    x = p.x - harbour.x,
    z = p.z - harbour.z
  if (p.pastime || !dt || p.y > 4.33 || (abs(z + 124.5) > 67 && abs(x + 82.5) > 66)) {
    locate(now)
    return
  }
  const t = now - dt
  locate(t)
  const amount = giveWater(p, t, dt)
  if (amount < 1) p.wakeClock = ((p.wakeClock || 0) - dt * (1 - amount)) % fleetPeriod
  locate(t + dt * amount)
}
