// Survey coordinates are local metres east and south of the station.
// Angle zero points east, positive clockwise when seen on the map.
const { sin, cos, atan2, hypot, PI, max, min } = Math
export const tau = 2 * PI
export const add = (a, b, w = 1) => [a[0] + w * b[0], a[1] + w * b[1]]
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1]]
export const mul = (a, s) => [a[0] * s, a[1] * s]
export const norm = (a) => hypot(a[0], a[1])
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1]
export const cross = (a, b) => a[0] * b[1] - a[1] * b[0]
export const unit = (a) => mul(a, 1 / (norm(a) || 1))
export const ray = (a) => [cos(a), sin(a)]
export const side = (a) => [-a[1], a[0]]
export const angle = (a) => atan2(a[1], a[0])
export const yaw = (a) => atan2(a[0], -a[1])
export const corner = (a, b, c) => cross(sub(b, a), sub(c, b))
export const lerp = (a, b, t) => [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]
export const dist = (a, b) => hypot(a[0] - b[0], a[1] - b[1])
export const step = (o, d, x, z) => [o[0] + x * d[0] - z * d[1], o[1] + x * d[1] + z * d[0]]
export const clamp = (v, a = 0, b = 1) => min(b, max(a, v))
export const along = (p, a, d) => dot(sub(p, a), d)
export const delta = (a) => atan2(sin(a), cos(a))
export function area(vertices) {
  let prev = vertices.at(-1),
    a = 0
  for (let p of vertices) {
    a += cross(prev, p)
    prev = p
  }
  return a * 0.5
}
export const count = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n, i))
export function arc(o, r, start, sweep, n) {
  return count(n, (t) => add(o, ray(start + t * sweep), r))
}
export function bezier(a, b, c, d, t) {
  const u = 1 - t,
    p = u * u * u,
    q = 3 * u * u * t,
    r = 3 * u * t * t,
    s = t * t * t
  return [p * a[0] + q * b[0] + r * c[0] + s * d[0], p * a[1] + q * b[1] + r * c[1] + s * d[1]]
}
export function cut(a, d, b, u) {
  const k = cross(d, u)
  return Math.abs(k) < 1e-9 ? null : add(a, d, cross(sub(b, a), u) / k)
}
export function contains(poly, p) {
  let odd = false
  let a = poly.at(-1)
  for (let b of poly) {
    if (a[1] > p[1] !== b[1] > p[1] && p[0] < ((b[0] - a[0]) * (p[1] - a[1])) / (b[1] - a[1]) + a[0])
      odd = !odd
    a = b
  }
  return odd
}
export function bounds(poly) {
  let x = Infinity,
    z = x,
    u = -x,
    v = u
  for (let p of poly) {
    x = min(x, p[0])
    z = min(z, p[1])
    u = max(u, p[0])
    v = max(v, p[1])
  }
  return [x, z, u, v]
}
export function nearest(line, p) {
  let distance = Infinity,
    result
  for (let j = 1; j < line.length; j++) {
    const a = line[j - 1],
      b = line[j],
      v = sub(b, a),
      w = sub(p, a)
    const t = clamp(dot(v, w) / max(1e-10, dot(v, v)))
    const q = add(a, v, t),
      d = dist(q, p)
    if (d < distance) {
      const tangent = unit(v)
      result = { q, i: j - 1, t, d, tangent, offset: cross(tangent, w) }
      distance = d
    }
  }
  return result
}
// Store centre-line distances once. The same interpolation is used for
// asphalt edges, barriers, lane tracks, indicators and snapped starts.
export function survey(source, entry = null, exit = null) {
  let points = [],
    metres = [],
    vectors = []
  let length = 0
  for (let p of source) {
    if (points.length) {
      const size = dist(p, points.at(-1))
      if (size < 0.0001) continue
      vectors.push(unit(sub(p, points.at(-1))))
      length += size
    }
    points.push(p)
    metres.push(length)
  }
  if (!vectors.length) throw Error('Zero length line')
  const tangent = points.map((p, i) =>
    i === 0
      ? entry || vectors[0]
      : i === vectors.length
        ? exit || vectors.at(-1)
        : unit(add(vectors[i - 1], vectors[i])),
  )
  function span(s) {
    let low = 0,
      high = metres.length - 1
    while (low + 1 < high) {
      const m = (low + high) >> 1
      if (s < metres[m]) high = m
      else low = m
    }
    return low
  }
  function frame(s, target) {
    const i = span(s)
    const t = (s - metres[i]) / (metres[i + 1] - metres[i])
    if (target) {
      // The traffic renderer consumes a sample immediately. Avoid three
      // new point arrays and a wrapper for every moving car, every frame.
      const a = points[i],
        b = points[i + 1],
        from = tangent[i],
        to = tangent[i + 1],
        u = clamp(t)
      const x = from[0] + u * (to[0] - from[0]),
        z = from[1] + u * (to[1] - from[1])
      const scale = 1 / (Math.sqrt(x * x + z * z) || 1)
      target.s = s
      target.p[0] = a[0] + t * (b[0] - a[0])
      target.p[1] = a[1] + t * (b[1] - a[1])
      target.v[0] = x * scale
      target.v[1] = z * scale
      return target
    }
    const v = unit(lerp(tangent[i], tangent[i + 1], clamp(t)))
    return { p: lerp(points[i], points[i + 1], t), v, s }
  }
  function at(s, w = 0) {
    const { p, v } = frame(s)
    return w ? [p[0] - v[1] * w, p[1] + v[0] * w] : p
  }
  function locate(p) {
    const q = nearest(points, p)
    return { ...q, s: metres[q.i] + (metres[q.i + 1] - metres[q.i]) * q.t }
  }
  return { points, metres, tangent, length, frame, at, locate }
}
