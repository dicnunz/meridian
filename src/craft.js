// Swept and rounded objects, still carried by one streaming batch. Each
// control samples position and normal once. Adjacent patches share the
// same physical point, including bevels and the inside of a turned rim.
const tau = Math.PI * 2
const plus = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const times = (a, s) => [a[0] * s, a[1] * s, a[2] * s]
const norm = (a) => times(a, 1 / (Math.hypot(...a) || 1))
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
export function pivot(B, x, y, z, a, build) {
  const [u, v, w, s, t] = [B.x, B.y, B.z, B.a, B.b]
  B.origin(...B.point(x, y, z), Math.atan2(t, s) + a)
  build()
  B.x = u
  B.y = v
  B.z = w
  B.a = s
  B.b = t
}

export function patch(B, n, m, control, tint, material = 0, shape) {
  const rows = []
  for (let j = 0; j <= m; j++) {
    const row = []
    for (let i = 0; i <= n; i++) row.push(control(i / n, j / m, i, j))
    rows.push(row)
  }
  for (let j = 0; j < m; j++)
    for (let i = 0; i < n; i++) {
      const a = rows[j][i],
        b = rows[j][i + 1],
        c = rows[j + 1][i + 1],
        d = rows[j + 1][i]
      const shade = typeof tint === 'function' ? tint(i, j) : tint
      const type = typeof material === 'function' ? material(i, j) : material
      B.quad(a[0], b[0], c[0], d[0], shade, type, 1, 1, 1, 4)
      if (a[1]) B.soften(a[1], b[1], c[1], d[1])
      let p = (B.uvEnd ?? B.st.length) - 8
      for (let v of [a, b, c, d]) {
        B.st[p++] = v[2]
        B.st[p++] = v[3]
      }
    }
  if (
    B.grids &&
    shape &&
    typeof material !== 'function' &&
    (shape === 'leaf' || typeof tint !== 'function')
  )
    B.recordGrid(n, m, shape)
}
export function bevel(B, x, y, z, w, h, d, r, tint, material = 0, options = {}) {
  const { plump = 0, tilt = 0, wave = 0, roll = 0, coarse = false } = options
  const size = [w * 0.5, h * 0.5, d * 0.5]
  const radius = Math.min(r, ...size.map((v) => 0.976 * v))
  const inner = size.map((a) => a - radius)
  const keys = size.map((a, i) => {
    let b = inner[i]
    if (coarse && !B.macro) return [-a, -b, b, a]
    let values = [-a, -a + radius * 0.534, -b]
    if (b > 1.46 * radius) values.push(0)
    if (plump && b > 1.93 * radius) values.push(-b * 0.563, b * 0.563)
    values.push(b, a - radius * 0.534, a)
    if (B.macro) {
      for (let t of [0.173, 0.751]) {
        const c = a - t * radius
        values.push(-c, c)
      }
    }
    return values.sort((u, v) => u - v)
  })
  let co = Math.cos(tilt),
    si = Math.sin(tilt),
    cr = Math.cos(roll),
    sr = Math.sin(roll)
  const turn = ([a, b, c]) => [
    a * cr - (b * co - c * si) * sr,
    a * sr + (b * co - c * si) * cr,
    b * si + c * co,
  ]
  for (let a = 0; a < 3; a++)
    for (let side of [-1, 1]) {
      const u = (a + 1) % 3,
        v = (a + 2) % 3
      patch(
        B,
        keys[u].length - 1,
        keys[v].length - 1,
        (s, t, i, j) => {
          const p = [0, 0, 0]
          p[u] = keys[u][i] * side
          p[v] = keys[v][j]
          p[a] = side * size[a]
          const core = p.map((c, k) => Math.min(inner[k], Math.max(-inner[k], c)))
          const n = norm(sub(p, core))
          const q = plus(core, times(n, radius))
          let l = n
          if (plump || wave) {
            const coords = core.map((c, k) => c / (inner[k] || 1))
            const bulge = coords.map((t) => 1 - t * t)
            const shifted = coords.map((c, k) => {
              let A = (k + 1) % 3,
                D = (k + 2) % 3
              return c * bulge[A] * bulge[D]
            })
            for (let k = 0; k < 3; k++) {
              const b = (k + 1) % 3,
                f = (k + 2) % 3
              q[k] +=
                plump * shifted[k] +
                wave *
                  n[k] *
                  (0.73 * Math.cos(q[b] * 23 + q[f] * 9) + 0.43 * Math.sin(q[b] * 41 - q[k] * 7))
            }
            l = norm(n.map((c, k) => c + coords[k] * (0.059 + plump * 0.847)))
          }
          const tex = a === 1 ? [q[0], -q[2]] : a === 0 ? [-q[2], q[1]] : [q[0], q[1]]
          return [plus([x, y, z], turn(q)), turn(l), tex[0], tex[1]]
        },
        tint,
        material,
        'bevel',
      )
    }
}
// Profile entries [radius, height] in rising order, optionally returning
// inside at the top lip. This gives a real, hollow body to bowls and cups.
export function turned(B, x, y, z, profile, col, mat = 0, segments = 18) {
  if (B.macro) {
    segments = Math.max(40, Math.ceil(segments * 3.25))
    profile = B.finishProfile(profile)
  }
  const slopes = [],
    distance = [0]
  for (let j = 0; j + 1 < profile.length; j++) {
    let w = profile[j + 1][0] - profile[j][0],
      h = profile[j + 1][1] - profile[j][1]
    slopes.push(norm([h, -w, 0]))
    distance.push(distance[j] + Math.hypot(w, h))
  }
  const mid = Math.max(...profile.map((p) => p[0]))
  patch(
    B,
    segments,
    profile.length - 1,
    (s, t, i, j) => {
      const a = s * tau,
        co = Math.cos(a),
        si = Math.sin(a)
      const [r, h] = profile[j]
      const [radial, up] = norm(plus(slopes[Math.max(0, j - 1)], slopes[Math.min(j, slopes.length - 1)]))
      return [[x + si * r, y + h, z + co * r], [si * radial, up, co * radial], s * mid * tau, distance[j]]
    },
    col,
    mat,
    'lathe',
  )
}

// Rotation-minimising frame along a polyline: conduit, cord, moulding
// or a piping seam. Rounded silhouette, continuous along joints.
export function pipe(B, points, r, tint, mat = 0, n = 6) {
  if (B.macro) {
    n = Math.max(n * 2, 16)
    if (points.length > 2 && typeof tint !== 'function' && typeof r !== 'function')
      points = B.finishProfile(points, true)
  }
  let path = points.map((p, i) =>
    norm(sub(points[Math.min(i + 1, points.length - 1)], points[Math.max(0, i - 1)])),
  )
  const frames = [],
    offset = [0]
  let v = Math.abs(path[0][1]) < 0.82 ? [0, 1, 0] : [1, 0, 0]
  for (let i = 0; i < points.length; i++) {
    const tangent = path[i]
    let u = norm(cross(v, tangent))
    v = norm(cross(tangent, u))
    frames.push([u, v])
    if (i) offset.push(offset[i - 1] + Math.hypot(...sub(points[i], points[i - 1])))
  }
  patch(
    B,
    n,
    points.length - 1,
    (s, t, i, j) => {
      let normal = plus(times(frames[j][0], Math.cos(tau * s)), times(frames[j][1], Math.sin(tau * s)))
      let radius = typeof r === 'function' ? r(t) : r
      return [plus(points[j], times(normal, radius)), normal, s * tau * radius, offset[j]]
    },
    tint,
    mat,
    'pipe',
  )
}
export function pathOf(n, fn) {
  return Array.from({ length: n + 1 }, (_, i) => fn(i / n))
}
