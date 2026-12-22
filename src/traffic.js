import { railWindow } from './borough/arterial.js'
import { X, Z, hash, shift, mod, urban, clamp } from './land.js'

// Two green windows per 48-second cycle. Every town has its own start offset.
// The shader stores this and the lane in the material index of each lens.
export function startAt(i, j) {
  return Math.floor(9 * hash(i & 63, j, 703)) - 4
}
export function signal(t, axis, offset) {
  let phase = mod(t - offset - 24 * axis, 48)
  return phase < 18 ? 2 : phase < 21 ? 1 : 0
}
export const lantern = `
vec3 signalLight(float m,vec2 st,inout vec3 paint){
  float stamp=m-100.;
  float axis=mod(floor(stamp/3.),2.);
  float sector=floor(stamp/6.)-4.;
  float lens=mod(stamp,3.);
  float phase=mod(clock-sector-axis*24.,48.);
  float on=phase<18.?2.:phase<21.?1.:0.;
  vec3 hue=lens<.5?vec3(1.,.036,.007):lens<1.5?vec3(1.,.51,.004):vec3(.031,.99,.53);
  float radius=length(st-.5);
  float mask=1.-smoothstep(.438,.487,radius);
  float grid=.83+.12*sin(st.y*91.)*sin(st.x*91.);
  paint=vec3(.085)+mask*(hue*.15-.047);
  return on==lens?hue*(grid+.73-.61*radius)*mask:vec3(.0);
}
`
// Hermite sections join at equal positions and velocities at both ends of
// each district. The elapsed clock therefore identifies a unique moving car
// without replaying all previous intersections or keeping hidden cars alive.
function arc(u, T, a, b, va, vb) {
  let f = u / T
  return a + (b - a) * f * f * (3 - 2 * f) + u * (1 - f) * (va * (1 - f) - vb * f)
}
export function path(axis, k, dir, urban, offset, u) {
  const D = axis ? Z : X
  const V = D / 144
  if (!urban) return u * V
  const S = -13.29 - k * 7.63
  const lag = offset - 3.83 * k - 3.31 - (dir > 0 ? 1.31 : 0)
  const arrive = lag + [-10.45, -6.18, -2.24, 0.93][k]
  const leave = lag + 0.58 + k * 2.32 + (dir > 0 ? 0.94 : 0)
  const V0 = 15.6 + 0.26 * k
  if (u < arrive - 6) {
    return arc(72 + u, arrive + 66, -D * 0.5, S - V0 * 3, V, V0)
  }
  if (u < arrive) return S - (V0 * (u - arrive) ** 2) / 12
  if (u < leave) return S
  if (u < leave + 5) return S + (V0 * (u - leave) ** 2) / 10
  return arc(u - leave - 5, 67 - leave, S + V0 * 2.5, D * 0.5, V0, V)
}
export function train(axis, dir, k, group, t) {
  const depart = axis * 24 + 3.31 + 3.83 * k + (dir > 0 ? 1.31 : 0) + group * 48
  const cycle = Math.floor((t - depart + 72) / 144)
  return { cycle, u: t - depart - cycle * 144 }
}
export function carAt(axis, i, j, k, dir, group, t, town = urban(i, j), offset = startAt(i, j)) {
  const { cycle, u } = train(axis, dir, k, group, t)
  const order = (axis ? j : i) - dir * cycle
  const lane = axis ? i : j
  const seed = (order & 63) * 4096 + (lane & 63) * 64 + axis * 32 + (dir > 0 ? 16 : 0) + group * 4 + k
  let d = path(axis, k, dir, town, offset, u)
  const adjustment =
    axis && !town && ((i + 13) & 63) === 0 && (j === 5 || j === 6)
      ? railWindow(j * Z + d * dir, dir, t)
      : null
  if (adjustment) d += adjustment.distance
  const z = j * Z + (axis ? d * dir : 2.04 * dir)
  const x = i * X + shift(axis ? z : j * Z) + (axis ? -dir * 2.12 : dir * d)
  const angle = axis ? Math.atan2((shift(z + 1) - shift(z - 1)) * 0.5 * dir, dir) : Math.PI * 0.5 * dir
  let brake = adjustment?.braking || false
  if (town) {
    const lag = offset - 3.83 * k - 3.31 - (dir > 0 ? 1.31 : 0)
    const arrive = lag + [-10.45, -6.18, -2.24, 0.93][k]
    const leave = lag + 0.58 + k * 2.32 + (dir > 0 ? 0.94 : 0)
    brake = u > arrive - 6 && u < leave - 0.13
  }
  const speed = adjustment
    ? adjustment.speed
    : town
      ? (path(axis, k, dir, town, offset, u + 0.006) - path(axis, k, dir, town, offset, u - 0.006)) / 0.012
      : (axis ? Z : X) / 144
  return { x, z, angle, brake, seed, d, speed }
}
export function traffic(p, t, callback, range = 469, which = -1, direction = 0) {
  const queue = which === -1 && p.mode === 'drive' && p.turnQueue?.until >= t ? p.turnQueue.cars : null
  const a = Math.round((p.x - shift(p.z)) / X),
    b = Math.round(p.z / Z)
  // On either side of a midpoint, include both sets of through traffic.
  for (let axis = 0; axis <= 1; axis++) {
    if (which !== -1 && axis !== which) continue
    const near = axis ? p.z / Z : (p.x - shift(b * Z)) / X
    const r = 0.5 + range / (axis ? Z : X)
    for (let index = Math.ceil(near - r); index <= near + r; index++) {
      const i = axis ? a : index,
        j = axis ? index : b
      const town = urban(i, j),
        offset = startAt(i, j)
      if (!axis && Math.abs(j) > 31) continue
      for (let dir = -1; dir <= 1; dir += 2)
        for (let k = 0; k < 4; k++)
          for (let group = 0; group < 3; group++) {
            if (direction && dir !== direction) continue
            let v = carAt(axis, i, j, k, dir, group, t, town, offset)
            let d = Math.hypot(v.x - p.x, v.z - p.z)
            const tail = queue?.get(v.seed)
            const elapsed = tail ? t - tail.stamp : Infinity
            const local = tail && elapsed >= 0 ? Math.max(0, tail.lag - 3.239 * elapsed) : 0
            if (Math.abs(v.z) > 49992 || d >= range + local) continue
            if (hash(v.seed - k, 80763, 4295) * 3.79 + 0.41 < k) continue
            if (local || (which === -1 && p.mode === 'drive' && p.cruise?.tails)) {
              const correction = local || p.cruise?.tails?.get(v.seed)
              if (local && elapsed < 0.05) {
                v.brake = tail.brake
                v.speed = tail.speed
                v.queued = true
              }
              if (correction > 0) {
                v.d -= correction
                if (axis) {
                  v.z -= dir * correction
                  v.x = i * X + shift(v.z) - dir * 2.12
                  v.angle = Math.atan2(0.5 * dir * (shift(v.z + 1) - shift(v.z - 1)), dir)
                } else v.x -= dir * correction
                if (p.v < 3) v.brake = true
                d = Math.hypot(v.x - p.x, v.z - p.z)
              }
            }
            callback(v, axis, dir, i, j, d)
          }
    }
  }
}

// Cyclists have a narrower footprint than a car. Give them a predictable
// gap on the shoulder and let traffic return to its lane gently afterwards.
export function passingRoom(offset, along, fallback, clearance = 2.327) {
  const d = Math.abs(offset),
    gap = Math.max(0, clearance - d)
  const side = offset > 0 ? 1 : offset < 0 ? -1 : fallback
  const u = clamp((Math.abs(along) - 4.2) / 21.3)
  return side * gap * (1 - u * u * (3 - 2 * u))
}

// Crossing arms use the same geometry helper here and for their night glows.
export function junction(i, j, callback) {
  let baseX = i * X,
    baseZ = j * Z
  const delta = startAt(i, j)
  for (let dir of [-1, 1]) {
    let z = baseZ + 8.03 * dir,
      x = baseX + shift(z)
    // One support per corner. The heads of the opposing crossings are
    // offset by a lane width, and face back towards the waiting drivers.
    callback(x - dir * 8.86, z, x - dir * 2.12, z, dir === 1 ? Math.PI : 0, 1, delta)
    x = baseX + shift(z) + dir * 8.86
    callback(
      x,
      z,
      baseX + shift(baseZ + dir * 2.04) + dir * 8.86,
      baseZ + 2.04 * dir,
      -dir * Math.PI * 0.5,
      0,
      delta,
    )
  }
}

// A walker follows a long narrow continuous loop along a city pavement.
// Slow to a standstill at the curb, leave during the green interval, and
// take a semicircular turn at each end of the walk. Alternate return lanes
// keep two neighbours from meeting face-to-face on the same line.
export function pavement(axis, i, j, side, k, t) {
  const key = (axis * 2 + (side > 0 ? 1 : 0)) * 12 + k
  const seed = ((i & 63) * 64 + (j & 63)) * 48 + key
  const offset = startAt(i, j)
  const time = t - offset - 24 * axis - 48 * k
  const lap = Math.floor((time + 144) / 288)
  const u = time - 288 * lap
  const dir = lap % 2 === 0 ? 1 : -1
  const length = 162 + hash(seed, 707) * 29
  const curb = 5.94 + 0.18 * hash(seed, 804)
  const turn = 143.39,
    radius = 0.51
  const accel = 0.81
  const wait = -1.16 - hash(seed, 444) * 15.2
  const release = 0.32 + hash(seed, 621) * 5.27
  const enter = (length - curb) / (turn + wait - accel * 0.5)
  const exit = (length + curb) / (turn - release - accel * 0.5)
  let q,
    speed,
    along = dir,
    across = 0,
    displacement = dir * radius
  if (Math.abs(u) > turn) {
    let s = Math.sign(u)
    let theta = ((Math.abs(u) - turn) * Math.PI) / (2 * (144 - turn))
    q = s * (length + radius * Math.sin(theta))
    displacement *= Math.cos(theta)
    speed = (radius * Math.PI) / (2 * (144 - turn))
    along *= Math.cos(theta)
    across = -dir * s * Math.sin(theta)
  } else if (u < wait - accel) {
    q = -length + (u + turn) * enter
    speed = enter
  } else if (u < wait) {
    q = -curb - ((u - wait) ** 2 * enter) / (2 * accel)
    speed = (enter * (wait - u)) / accel
  } else if (u < release) {
    q = -curb
    speed = 0
  } else if (u < release + accel) {
    q = -curb + ((u - release) ** 2 * exit) / (2 * accel)
    speed = (exit * (u - release)) / accel
  } else {
    q = length - (turn - u) * exit
    speed = exit
  }
  const delta = side * 7.51 + (axis ? -1 : 1) * displacement
  const z = j * Z + (axis ? dir * q : delta)
  const x = i * X + shift(z) + (axis ? delta : dir * q)
  const vz = axis ? along : across
  const vx = (axis ? -across : along) + 0.5 * (shift(z + 1) - shift(z - 1)) * vz
  const angle = Math.atan2(vx, vz)
  return {
    x,
    z,
    angle,
    speed: speed * Math.hypot(vx, vz),
    id: Math.floor(hash(seed, 8641) * 24),
    seed,
    pause: Math.abs(q) > 54 && length - Math.abs(q) > 43,
  }
}
