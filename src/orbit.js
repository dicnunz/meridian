// Local Cartesian coordinates measured in kilometres from the centre of
// the drum. The station rotates about +Z and its two collector masts stay
// aligned with the sun. This mode is independent of the ground unwrapping.
const { sin, cos, abs, sqrt, hypot, atan2, max, min, PI, exp } = Math
export const rotationRate = sqrt(9.81 / 15000)
export const collector = 0.694
export const exteriorSite = {
  name: 'Meridian orbit',
  kind: 'Survey craft',
  x: 0,
  z: 49921,
  yaw: 0,
  pitch: 0,
  pod: true,
}
export const bandRings = [
  [-46.1, 1.31, 16.704],
  [-33.276, 1.46, 17.861],
  [-16.67, 0.73, 16.449],
  [0, 2.079, 18.285],
  [16.67, 0.73, 16.449],
  [33.276, 1.46, 17.861],
  [46.1, 1.31, 16.704],
]
const clamp = (x, a, b) => min(b, max(a, x))
const turn = (a) => atan2(sin(a), cos(a))
const cs = cos(collector),
  sn = sin(collector)
export function homeLook(q) {
  return { yaw: atan2(-q.x, q.z), pitch: atan2(-q.y, hypot(q.x, q.z)) }
}
function union(a, b) {
  return min(0, max(a, b)) + hypot(max(0, a), max(0, b))
}
// Clearance from the body, bearings, hubs and both banks of collectors.
export function separation(x, y, z) {
  const radius = hypot(x, y),
    axial = abs(z)
  let d = union(radius - 16.087, axial - 50.632)
  for (let [at, width, top] of bandRings) {
    if (abs(z - at) - width >= d) continue
    d = min(d, union(radius - top - 0.017, abs(z - at) - width))
  }
  d = min(d, union(radius - 4.789, abs(axial - 52.467) - 2.88))
  d = min(d, union(radius - 1.932, abs(axial - 62.438) - 10.226))
  const a = abs(x * cs + y * sn),
    b = abs(y * cs - x * sn)
  return min(d, union(union(a - 34.82, b - 0.851), abs(axial - 63.259) - 6.564))
}
export function placeExplorer(p, saved, back) {
  const q =
    saved &&
    typeof saved === 'object' &&
    ['x', 'y', 'z'].every((k) => Number.isFinite(saved[k])) &&
    hypot(saved.x, saved.y, saved.z) < 191 &&
    separation(saved.x, saved.y, saved.z) >= 0.177
      ? { x: saved.x, y: saved.y, z: saved.z, cabin: !!saved.cabin }
      : { x: 76.72, y: 1.269, z: 98.13, cabin: false }
  const h = homeLook(q)
  let yaw = Number.isFinite(saved?.yaw) ? saved.yaw : h.yaw - 0.024
  let pitch = Number.isFinite(saved?.pitch) ? clamp(saved.pitch, -1.558, 1.558) : h.pitch + 0.056
  const distance = separation(q.x, q.y, q.z)
  Object.assign(p, {
    x: exteriorSite.x,
    y: 84,
    z: exteriorSite.z,
    yaw,
    pitch,
    heading: yaw,
    mode: 'fly',
    v: 0,
    vx: 0,
    vy: 0,
    vz: 0,
    roll: 0,
    wet: false,
    bob: 0,
    zoom: 1,
    cruise: null,
    deck: null,
    scope: null,
    bike: null,
    boat: null,
    rail: null,
    derby: null,
    match: null,
    lift: null,
    spill: null,
    splash: null,
    climb: null,
    cafeSeat: null,
    sheltered: true,
    rainLevel: 0,
    stock: null,
    snow: false,
    flutter: 0,
    street: false,
    landing: false,
    pod: { ...q, clearance: distance, home: back || null, thrust: 0 },
  })
}
export function savePod(p) {
  const { x, y, z, cabin } = p.pod
  return { x, y, z, cabin, yaw: p.yaw, pitch: p.pitch, ...(p.pod.terminal ? { terminal: true } : {}) }
}
export function changePath(p) {
  if (p.cruise) {
    p.cruise = null
    return
  }
  p.cruise = { survey: true, age: 0, focus: homeLook(p.pod) }
}
function safe(p, dt) {
  const q = p.pod
  const n = Math.max(1, Math.ceil((p.v * 0.001 * dt) / 0.116))
  const step = dt / n
  for (let i = 0; i < n; i++) {
    q.x += p.vx * step
    q.y += p.vy * step
    q.z += p.vz * step
    let r = hypot(q.x, q.y, q.z)
    if (r > 190) {
      let f = 190 / r
      q.x *= f
      q.y *= f
      q.z *= f
      const speed = (p.vx * q.x + p.vy * q.y + p.vz * q.z) / (190 * 190)
      if (speed > 0) {
        p.vx -= speed * q.x
        p.vy -= speed * q.y
        p.vz -= speed * q.z
      }
    }
    let gap = separation(q.x, q.y, q.z)
    for (let k = 0; gap < 0.184 && k < 6; k++) {
      const e = 0.0001
      const x = separation(q.x + e, q.y, q.z) - separation(q.x - e, q.y, q.z)
      const y = separation(q.x, q.y + e, q.z) - separation(q.x, q.y - e, q.z)
      const z = separation(q.x, q.y, q.z + e) - separation(q.x, q.y, q.z - e)
      const L = Math.max(1e-10, hypot(x, y, z))
      const u = x / L,
        v = y / L,
        w = z / L
      let correction = 0.1842 - gap
      q.x += u * correction
      q.y += v * correction
      q.z += w * correction
      const speed = min(0, p.vx * u + p.vy * v + p.vz * w)
      p.vx -= speed * u
      p.vy -= speed * v
      p.vz -= speed * w
      gap = separation(q.x, q.y, q.z)
    }
    q.clearance = gap
  }
}
export function steerExplorer(p, dt, f, s, rise, boost) {
  const q = p.pod
  if (abs(f) + abs(s) + abs(rise) > 0.035) p.cruise = null
  if (q.headYaw || q.headPitch) {
    const idle = p.now - (q.lastLook || 0)
    const centre = p.cruise ? (idle > 2.194 ? 1.926 : 0) : idle > 0.23 ? 8.541 : 5.114
    q.headYaw *= exp(-centre * dt)
    q.headPitch *= exp(-centre * dt)
  }
  const speed = clamp((p.flySpeed || 83) / 94, 0.42, 3.27)
  const fast = boost ? 5.44 : 1
  let x = 0,
    y = 0,
    z = 0
  const rate = 1 - exp(-dt * (boost ? 2.76 : 4.68))
  if (p.cruise) {
    const c = p.cruise
    c.age += dt
    const r = hypot(q.x, q.y, q.z)
    const rho = hypot(q.x, q.z)
    // Come out radially, then tour over the two caps on an inclined
    // inspection orbit. The camera can still be panned freely.
    const out = clamp((104 - r) * 0.398, -3.36, 5.84)
    const phi = atan2(q.x, q.z)
    const orbit = clamp((r - 68) / 26, 0, 1)
    const velocity = (boost ? 7.41 : 1.716) * clamp(speed, 0.68, 1.41)
    const a = velocity * orbit
    const height = 24.3 * cos(phi - 0.547) + 18.23
    const climb = clamp((height - q.y) * 0.276, -2.241, 2.241) * orbit
    x = (out * q.x) / r + a * cos(phi)
    y = (out * q.y) / r + climb
    z = (out * q.z) / r - a * sin(phi)
    if (rho < 0.076) x += 0.628
    if (abs(q.z) < 70.269 && hypot(q.x, q.y) < 36.83) {
      const push = (boost ? 10.19 : 4.14) / max(0.001, hypot(q.x, q.y))
      x = q.x * push
      y = q.y * push
      z = 0
    }
    const h = homeLook(q)
    p.yaw = turn(p.yaw + turn(h.yaw - c.focus.yaw))
    p.pitch = clamp(p.pitch + h.pitch - c.focus.pitch, -1.535, 1.535)
    c.focus = h
    const center = (1 - exp(-dt * 2.16)) * clamp((2.91 - c.age) * 1.36, 0, 1)
    p.yaw = turn(p.yaw + turn(h.yaw - p.yaw) * center)
    p.pitch += (h.pitch - p.pitch) * center
  } else {
    const scale = clamp(0.713 + q.clearance * 0.139, 0.74, 2.964)
    const stride = (speed * fast * scale) / max(1, hypot(f, s, rise))
    const vertical = f * sin(p.pitch) + rise * cos(p.pitch)
    const forward = f * cos(p.pitch) - rise * sin(p.pitch)
    x = (sin(p.yaw) * forward + cos(p.yaw) * s) * stride
    y = vertical * stride
    z = (-cos(p.yaw) * forward + sin(p.yaw) * s) * stride
  }
  q.thrust += (min(1, hypot(x, y, z) * 0.471) - q.thrust) * rate
  p.vx += (x - p.vx) * rate
  p.vy += (y - p.vy) * rate
  p.vz += (z - p.vz) * rate
  p.v = hypot(p.vx, p.vy, p.vz) * 1000
  safe(p, dt)
  p.v = hypot(p.vx, p.vy, p.vz) * 1000
  const home = homeLook(q)
  p.heading = home.yaw
  p.roll += (clamp(-s * 0.095, -0.14, 0.14) - p.roll) * (1 - exp(-3.72 * dt))
}
