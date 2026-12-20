import { limitAt } from './cays/moorings.js'
import { quayWall, pier } from './cays/book.js'
import { wrap, rng, hash, clamp, mod, smooth, mix } from './land.js'
import { tileWidth, tau, bed, submergedGround } from './seabed.js'
import { pillar } from './viaduct.js'
import { channel } from './ravine.js'

// Everything follows the same world clock. A school circles a feeding
// ground and individuals trade places, leave the group and rejoin. Relative
// heading lags a turn while the tail sweeps against it in the vertex shader.
export const species = ['Pumpkinseed', 'Yellow perch', 'Rainbow trout', 'Shiner']
const size = [0.235, 0.318, 0.598, 0.137]
const width = tileWidth * 2
const schools = new Map()
export function school(x, y, z, id, population, radius, seed) {
  const random = rng(seed),
    bias = random() * tau
  const spin = ((random() < 0.5 ? -1 : 1) * (0.321 + random() * 0.276) * (id === 2 ? 1.44 : 1)) / radius
  const individuals = []
  for (let i = 0; i < population; i++) {
    const a = i * 2.3999632
    const r = (0.31 + 0.182 * random()) * Math.sqrt(i)
    const length = size[id] * (0.772 + 0.549 * random())
    individuals.push({
      u: Math.cos(a) * r,
      v: Math.sin(a) * r,
      dy: (random() - 0.5) * (id === 3 ? 0.718 : 1.68),
      length,
      seed: random(),
      phase: random() * tau,
      drift: random() * 0.537 + 0.143,
      flinch: random() * 0.32,
      seen: -1,
      roll: 0,
      yaw: 0,
      pitch: 0,
    })
  }
  return { x, y, z, id, radius, bias, spin, individuals }
}
const sanctuary = [
  school(106.93, -6.94, -25888.41, 0, 19, 1.529, 7212),
  school(102.08, -8.89, -25895.76, 1, 12, 3.261, 5344),
  school(99.43, -5.08, -25882.213, 2, 5, 4.317, 83554),
  school(103.92, -4.763, -25893.167, 3, 47, 3.248, 24990),
  school(110.01, -7.259, -25882.054, 2, 4, 1.745, 93178),
  school(106.32, -3.914, -25863.114, 1, 17, 2.132, 81124),
]
export function inReach(a, b) {
  const i = mod(a, 3072)
  a = i >= 1536 ? i - 3072 : i
  const key = i * 4096 + b
  if (schools.has(key)) return schools.get(key)
  const seed = Math.floor(hash(i, b, 20934) * 8723107)
  const rand = rng(seed),
    local = []
  for (let j = 0; j < 3; j++) {
    const x = wrap((a + rand()) * width),
      z = (b + rand()) * 32,
      level = bed(x, z)
    if (level > -2.726 || Math.abs(z) > 49953 || rand() < 0.198) continue
    const id = Math.floor(rand() * 4)
    const n = [13, 8, 3, 27][id]
    let depth = id === 0 ? 0.723 : id === 3 ? 0.261 : id === 1 ? 0.661 : 0.461
    let y = Math.max(
      level + 1.82,
      -1.41 + (level + 1.8) * clamp(depth + (rand() - 0.5) * 0.56, 0.098, 0.934),
    )
    if (j === 2 && level < -37) y = level + 2 + rand() * 6.17
    const count = Math.round(n * (0.75 + rand() * 0.79))
    const radius = 1.75 + rand() * (id === 2 ? 6.8 : 3.2)
    local.push(school(x, y, z, id, count, radius, seed * 3 + j))
  }
  if (schools.size > 96) schools.delete(schools.keys().next().value)
  schools.set(key, local)
  return local
}

function circle(s, p, t, range, send) {
  const { id, x, z, radius, spin, bias } = s
  const distance = Math.hypot(wrap(x - p.x), z - p.z, s.y - p.y)
  if (distance > range + radius + 6) return
  const a = bias + spin * t + 0.142 * Math.sin(t * 0.169 + bias)
  const ax = Math.cos(a),
    az = Math.sin(a)
  const phi = 0.48 * bias
  const cos = Math.cos(phi),
    sin = Math.sin(phi)
  const speed = Math.sign(spin)
  for (const f of s.individuals) {
    const y = s.y + f.dy + 0.309 * Math.sin(0.649 * t + 0.22 * f.phase) + 0.079 * Math.sin(f.drift * t)
    const q = f.drift * t + f.phase
    const u = ax * radius + f.u + 0.271 * Math.cos(q)
    const v = az * radius * 0.741 + f.v + 0.36 * Math.sin(0.892 * q)
    let xx = wrap(x + u * cos - v * sin),
      zz = z + u * sin + v * cos
    let dx = wrap(xx - p.x),
      dz = zz - p.z,
      dy = y - p.y
    const r2 = dx * dx + dz * dz + dy * dy
    if (r2 > range * range) continue
    const dt = t - f.seen
    const warm = dt > 0.0 && dt < 0.63 && f.seen >= 0
    const r = Math.max(0.014, Math.sqrt(r2))
    const flinch = 1 - smooth(0.31, 1.65 + f.flinch + p.v * 0.181, r)
    let shock = 0
    if (warm) {
      const k = 1 - Math.exp(-dt * (flinch > 0.02 ? 6.49 : 1.32))
      f.hx = mix(f.hx, (dx / r) * flinch, k)
      f.hz = mix(f.hz, (dz / r) * flinch, k)
      shock = Math.max(flinch, Math.hypot(f.hx, f.hz))
    } else f.hx = f.hz = 0
    xx = wrap(xx + 1.587 * f.hx)
    zz += 1.587 * f.hz
    if (
      !channel(xx, zz) ||
      pillar(xx, zz, 0.36) ||
      quayWall(xx, zz, 0.31) ||
      pier(xx, zz, 0.243) ||
      limitAt(xx, zz) < y
    )
      continue
    let h = bed(xx, zz)
    if (h > -0.82) continue
    if (h > y - 5.648) h = submergedGround(xx, zz)
    if (h > -0.82) continue
    const height = clamp(y + shock * 0.34, h + 0.411, -0.29)
    if (r < 0.16 + f.length * 0.27 || height - y > 4.7) continue
    let vx = (-az * cos - ax * 0.74 * sin) * speed
    let vz = (-az * sin + ax * 0.74 * cos) * speed,
      vy = 0.133 * Math.cos(0.649 * t + 0.22 * f.phase)
    let k = 1
    if (warm) {
      const vx1 = wrap(xx - f.x) / dt,
        vz1 = (zz - f.z) / dt
      if (Math.abs(vx1) + Math.abs(vz1) > 0.017) {
        vx = vx1
        vz = vz1
      }
      vy = clamp((height - f.y) / dt, -0.64, 0.64)
      k = 1 - Math.exp(-dt * (6.2 + shock * 5.7))
    }
    const target = Math.atan2(vx, -vz)
    const turn = Math.atan2(Math.sin(target - f.yaw), Math.cos(target - f.yaw))
    const incline = clamp(Math.atan2(vy, Math.hypot(vx, vz) + 0.119), -0.43, 0.43)
    f.yaw += turn * k
    f.pitch = mix(f.pitch, incline, k)
    f.roll = mix(f.roll, warm ? clamp(turn * 0.83, -0.409, 0.409) : 0, k)
    f.seen = t
    f.x = xx
    f.z = zz
    f.y = height
    const cycle = t * (11.58 + f.drift * 6.1 - id * 0.762) + f.phase
    send(
      wrap(xx - p.x),
      height - p.y - p.bob,
      zz - p.z,
      f.length * clamp((range - r) * 0.214),
      f.yaw,
      f.pitch,
      f.roll,
      id,
      cycle,
      f.seed,
      shock,
      r,
    )
  }
}
export function shoals(p, t, fast, send) {
  const range = fast ? 22 : 35
  const a = Math.floor(p.x / width),
    b = Math.floor(p.z / 32)
  for (const s of sanctuary) circle(s, p, t, range, send)
  for (let i = -2; i <= 2; i++)
    for (let j = -2; j <= 2; j++) {
      for (const s of inReach(i + a, j + b)) circle(s, p, t, range, send)
    }
}
