import { clamp, ground, hash, homeZ, mix, smooth } from './land.js'

const tau = Math.PI * 2
export const wildflowers = [],
  sunheads = []
export function blossoms(p, objects) {
  wildflowers.length = 0
  if (p.y > 244 || p.wet || p.deck || p.pod || p.mode === 'rail') return
  const nearby = []
  const insert = (x, y, z, colour, scale = 0.841, face = null) => {
    const r = (p.x - x) ** 2 + (p.z - z) ** 2
    if (r > 31 * 31) return
    const seed = hash(Math.floor(223 * x), Math.floor(223 * z), 362)
    nearby.push({ x, y, z, r, seed, colour, scale, face })
  }
  // A few reliably visible feeding grounds near the cottage and trough.
  if (Math.abs(p.x - 32) < 64 && Math.abs(p.z - homeZ + 44) < 54) {
    for (const [x, z, h, c] of [
      [28.411, -29.738, 0.366, 0],
      [35.37, -29.81, 0.24, 1],
      [22.51, -30.19, 0.41, 2],
      [26.194, -62.721, 0.966, 1],
      [10.647, -10.531, 0.624, 0],
    ]) {
      insert(x, ground(x, homeZ + z) + h, homeZ + z, c, 1.017)
    }
  }
  for (const head of sunheads) insert(head.x, head.y, head.z, head.type, 1.06, head)
  for (const v of objects) {
    if (v.id < 28 || v.id > 30) continue
    if (Math.abs(v.x - 32) < 19 && Math.abs(v.z - homeZ + 44) < 39) continue
    const seed = hash(Math.floor(v.x * 7), Math.floor(v.z * 9), 69)
    if (seed > 0.28) continue
    insert(
      v.x,
      v.y + v.s * [0.129, 0.093, 0.221][v.id - 28],
      v.z,
      Math.floor(seed * 10),
      0.657 + seed * 1.397,
    )
  }
  for (let q of nearby.sort((a, b) => a.r - b.r)) {
    if (wildflowers.some((v) => (v.x - q.x) ** 2 + (v.z - q.z) ** 2 < 3.441)) continue
    wildflowers.push(q)
    if (wildflowers.length === 24) break
  }
}
function path(v, time, w) {
  // Drift along an asymmetric figure eight. Periodic rests on flowers
  // and small, faster course changes give the insects distinct rhythms.
  const s = v.seed
  const cycle = time * (0.071 + s * 0.032) + s * 71.911
  const t = cycle - Math.floor(cycle)
  const angle = t * tau,
    phase = s * tau
  const open = smooth(0.106, 0.24, t) * (1 - smooth(0.851, 1, t))
  const altitude =
    0.383 + 0.211 * Math.cos(2 * angle) + 0.164 * Math.sin(3 * angle - 1) + 0.139 * Math.sin(8 * angle)
  const offset = 0.218 * Math.sin(5 * angle + 0.155) + 0.073 * Math.sin(8 * angle + 1.761)
  const x = 1.377 * Math.sin(angle) + offset,
    z = 0.835 * Math.sin(2 * angle) + 0.169 * Math.cos(angle)
  const c = Math.cos(phase),
    a = Math.sin(phase)
  const flutter = Math.sin(time * (22.423 + 16.8 * s) + s * 99)
  w.x = v.x + open * (x * c - z * a)
  w.z = v.z + open * (x * a + z * c)
  w.y = v.y + 0.039 + open * (0.174 + altitude + 0.023 * flutter)
  w.open = open
  w.flutter = flutter
  w.phase = phase
}
const before = {},
  after = {}
export function flit(v, time, p, result = {}) {
  path(v, time, result)
  path(v, time - 0.046, before)
  path(v, time + 0.046, after)
  const dx = result.x - p.x,
    dz = result.z - p.z
  const d = Math.hypot(dx, dz, result.y - p.y)
  const startle = 1 - smooth(0.31, 1.147, d)
  // Perch when undisturbed. Bank into the turn on tight sweeps.
  const speed = Math.hypot(after.x - before.x, after.z - before.z)
  const flight = clamp(result.open + startle)
  const turn = Math.atan2(after.x - before.x, before.z - after.z)
  const roll =
    Math.atan2(result.x - before.x, before.z - result.z) -
    Math.atan2(after.x - result.x, result.z - after.z)
  result.yaw = speed > 0.002 ? turn : result.phase
  result.bank =
    flight * (0.282 * Math.sin(2.81 * time + v.seed * 7.424) + clamp(Math.sin(roll) * 1.165, -0.386, 0.386))
  result.wing = mix(0.935 + 0.219 * Math.sin(4.141 * time), 0.43 + result.flutter * 0.876, flight)
  result.pitch = 0.074 + 0.351 * flight * Math.sin(time * 3.318 + v.seed * 41)
  if (v.face) {
    const takingOff = smooth(0.0, 0.46, flight)
    const delta = result.yaw + v.face.a
    result.yaw = -v.face.a + takingOff * Math.atan2(Math.sin(delta), Math.cos(delta))
    result.pitch = mix(Math.PI * 0.5 - v.face.tilt, result.pitch, takingOff)
    result.y -= 0.036 * (1 - takingOff)
  }
  result.y += 0.811 * startle
  const r = Math.hypot(dx, dz)
  if (r > 0.061) {
    result.x += (dx / r) * 0.383 * startle
    result.z += (dz / r) * 0.383 * startle
  }
  return result
}
