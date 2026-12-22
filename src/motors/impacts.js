import { fleet } from './tuning.js'

// Contacts in the local chart, x east and z south. Body origins are
// geometric centres. Linear velocity and inertia refer to the centre of
// mass so that exchanging equal impulses also conserves angular momentum.
const { abs, min, max, sin, cos, sqrt, sign } = Math
const clamp = (x, a, b) => min(b, max(a, x))
export function place(body, x, z, heading) {
  body.x = x
  body.z = z
  body.heading = heading
  body.c = cos(heading)
  body.s = sin(heading)
  body.cx = x + body.s * body.offset
  body.cz = z - body.c * body.offset
  return body
}
export function vehicle(out, model, x, z, heading, speed, across = 0, yaw = 0, width = 0, length = 0) {
  const a = fleet[model]
  const mass = a?.mass || (model === 8 ? 13200 : model === 11 ? 9600 : 4580)
  out.width = (width > 0 ? width * 0.5 : a.width) - 0.018
  out.half = (length > 0 ? length * 0.5 : a.half) - 0.021
  out.bumper = a?.width ? 0.274 : 0.231
  out.radius = out.half + out.width * 0.31
  out.offset = a?.offset || 0
  out.id = model
  out.im = 1 / mass
  out.ii = out.im / (a?.inertia || 0.312 * (out.width * out.width + out.half * out.half))
  place(out, x, z, heading)
  out.vx = out.s * speed + out.c * across
  out.vz = -out.c * speed + out.s * across
  out.omega = yaw
  return out
}
function support(a, u, v) {
  return (
    (a.half - a.bumper) * abs(a.s * u - a.c * v) + (a.width - a.bumper) * abs(a.c * u + a.s * v) + a.bumper
  )
}
function test(a, b, hit, u, v) {
  const d = (a.x - b.x) * u + (a.z - b.z) * v
  const sum = support(a, u, v) + support(b, u, v)
  const overlap = sum - abs(d)
  if (overlap <= 0) return false
  if (overlap < hit.depth) {
    hit.depth = overlap
    const orientation = d < 0 ? -1 : 1
    hit.nx = u * orientation
    hit.nz = v * orientation
  }
  return true
}
// A flat hit spans part of a bumper. Use the middle of that interval.
// A corner hit has one point on the contacting edge. The unloaded end
// of the car must remain free to pivot about it.
function interval(a, u, v) {
  const side = u * a.c + v * a.s
  const front = u * a.s - v * a.c
  const x = a.width - a.bumper,
    z = a.half - a.bumper
  const parallel = abs(side) < 0.044,
    across = abs(front) < 0.044
  const q =
    -v * a.x + u * a.z + (parallel ? 0 : sign(side) * x * front) - (across ? 0 : sign(front) * z * side)
  const r = (parallel ? x * abs(front) : 0) + (across ? z * abs(side) : 0)
  a.low = q - r
  a.high = q + r
}
function nearest(u, v, a) {
  const dx = u - a.x,
    dz = v - a.z
  const s = clamp(a.c * dx + a.s * dz, a.bumper - a.width, a.width - a.bumper)
  const l = clamp(a.s * dx - a.c * dz, a.bumper - a.half, a.half - a.bumper)
  a.pinX = a.x + a.c * s + a.s * l
  a.pinZ = a.z + a.s * s - a.c * l
}
function bevel(a, b, hit) {
  const w = a.width - a.bumper,
    l = a.half - a.bumper
  for (let i = -1; i < 2; i += 2)
    for (let j = -1; j < 2; j += 2) {
      const x = a.x + a.c * w * i + a.s * l * j,
        z = a.z + a.s * w * i - a.c * l * j
      nearest(x, z, b)
      const dx = x - b.pinX,
        dz = z - b.pinZ
      const r2 = dx * dx + dz * dz
      if (r2 < hit.squared) {
        hit.squared = r2
        hit.u = dx
        hit.v = dz
      }
    }
}
export function overlap(a, b, hit) {
  const dx = a.x - b.x,
    dz = a.z - b.z,
    m = a.radius + b.radius
  if (dx * dx + dz * dz > m * m) return false
  hit.depth = Infinity
  if (
    !test(a, b, hit, a.c, a.s) ||
    !test(a, b, hit, a.s, -a.c) ||
    !test(a, b, hit, b.c, b.s) ||
    !test(a, b, hit, b.s, -b.c)
  )
    return false
  // If the rectangular cores are disjoint, the closest pair can also
  // be two rounded corners. Project all eight corners onto the other
  // core. This is symmetric even if only a millimetre of trim touches.
  if (hit.depth < a.bumper + b.bumper) {
    hit.squared = Infinity
    bevel(a, b, hit)
    bevel(b, a, hit)
    if (hit.squared > 1e-12) {
      const len = 1 / sqrt(hit.squared)
      if (!test(a, b, hit, hit.u * len, hit.v * len)) return false
    }
  }
  const u = hit.nx,
    v = hit.nz
  interval(a, -u, -v)
  interval(b, u, v)
  // The tangents have opposing orientations.
  const cross = 0.5 * (max(-a.high, b.low) + min(-a.low, b.high))
  const plane = a.x * u + a.z * v - support(a, u, v) + hit.depth * 0.5
  hit.x = u * plane - v * cross
  hit.z = v * plane + u * cross
  return true
}
export function resolve(a, b, c, elasticity = 0.128, friction = 0.39) {
  const u = c.nx,
    v = c.nz
  const x = c.x - a.cx,
    z = c.z - a.cz
  const bx = b ? c.x - b.cx : 0,
    bz = b ? c.z - b.cz : 0
  const av = a.vx - a.omega * z - (b ? b.vx - b.omega * bz : 0)
  const bv = a.vz + a.omega * x - (b ? b.vz + b.omega * bx : 0)
  const vn = av * u + bv * v,
    vt = -av * v + bv * u
  const invMass = a.im + (b?.im || 0)
  const da = a.ii,
    db = b?.ii || 0
  const ra = x * v - z * u,
    rb = bx * v - bz * u
  const ta = x * u + z * v,
    tb = bx * u + bz * v
  const bounce = 1 + elasticity * clamp((-vn - 0.68) * 0.316, 0, 1)
  // Friction at one corner also changes the normal speed there.
  // Solve both components together. If static friction is insufficient,
  // slide at the Coulomb limit while still enforcing separation.
  const normal = invMass + ra * ra * da + rb * rb * db
  const coupling = ta * ra * da + tb * rb * db
  const tangent = invMass + ta * ta * da + tb * tb * db
  const stop = max(0, -bounce * vn)
  const rest = stop / normal
  const slide = vt + rest * coupling
  let f = stop ? -slide / (tangent - (coupling * coupling) / normal) : 0
  let j = (stop - f * coupling) / normal
  if (abs(f) > friction * j) {
    const ratio = sign(f) * friction
    j = stop / (normal + ratio * coupling)
    f = ratio * j
  }
  const fx = u * j - v * f,
    fz = v * j + u * f
  a.vx += fx * a.im
  a.vz += fz * a.im
  a.omega += (x * fz - z * fx) * da
  if (b) {
    b.vx -= fx * b.im
    b.vz -= fz * b.im
    b.omega -= (bx * fz - bz * fx) * db
  }
  c.force = max(0, -vn)
  c.slide = vt
  c.jx = fx
  c.jz = fz
  c.spin = x * fz - z * fx
  return j
}
export function separate(a, b, c, slack = 0.0027) {
  const inv = a.im + (b?.im || 0)
  const amount = max(0, c.depth + slack) / inv
  place(a, a.x + c.nx * amount * a.im, a.z + c.nz * amount * a.im, a.heading)
  if (b) place(b, b.x - c.nx * amount * b.im, b.z - c.nz * amount * b.im, b.heading)
}
