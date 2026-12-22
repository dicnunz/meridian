import {
  PI,
  sin,
  abs,
  sign,
  max,
  sqrt,
  mix,
  white,
  trim,
  metal,
  paint,
  carbon,
  polished,
  fair,
  gradient,
  bead,
} from './form.js'
// Round only the last rx and ry of a rectangular panel. The centre
// stays linear so a trim can have an exact registration with a stamp.
export function rolled(x, y, rx, ry) {
  const a = max(0, (abs(x) - 1 + rx) / rx),
    b = max(0, (abs(y) - 1 + ry) / ry)
  const u = x + sign(x) * rx * a * (sqrt(max(0, 1 - 0.5 * b * b)) - 1)
  const v = y + sign(y) * ry * b * (sqrt(max(0, 1 - 0.5 * a * a)) - 1)
  return [u, v]
}

function edgeLoop(X, Y) {
  const edge = []
  for (let j = 0; j < 4; j++) {
    const stops = j % 2 === 0 ? X : Y
    const horizontal = j % 2 === 0
    const n = stops.length - 1
    for (let k = 0; k < n; k++) {
      const i = j < 2 ? k : n - k,
        a = stops[i]
      const u = horizontal ? mix(-1, 1, i / n) : j === 1 ? 1 : -1
      const v = horizontal ? (j === 0 ? -1 : 1) : mix(-1, 1, i / n)
      const q = horizontal ? a : j === 1 ? X.at(-1) : X[0]
      const w = horizontal ? (j === 0 ? Y[0] : Y.at(-1)) : a
      edge.push([u, v, q, w])
    }
  }
  edge.push(edge[0])
  return edge
}
export function pierce(d, e, X, Y, shape, rx, ry) {
  const { B, fine, near, face, inverse } = d
  const edges = edgeLoop(X, Y)
  const region = (x, y) => shape(...rolled(x, y, rx, ry))
  const perimeter = edges.map((p, i) => i)
  const limits = edges.map(([x, y, q, v]) => {
    const [a, b] = region(x, y)
    return [q, v, a, inverse(b)]
  })
  const at = (q, v) => face(e, q, v)
  const wrap = (i, k) => {
    const [q, v, a, b] = limits[i]
    return [mix(q, a, k), mix(v, b, k)]
  }
  const shell = (i, k) => at(...wrap(i, k))
  fair(
    B,
    perimeter,
    fine ? [0, 0.213, 0.454, 0.684, 0.897, 1] : [0, 0.63, 1],
    shell,
    white,
    paint,
    fine ? (i, k) => gradient(at, ...wrap(i, k)) : null,
  )
  const pt = (u, v, h = 0) => {
    const [q, t] = region(u, v)
    return face(e, q, inverse(t), h)
  }
  // A sweep along the reveal. The first and last vertices lie exactly
  // on the panel immediately outside, including the curves of the lamp.
  const ring = (columns, c, id, cap = false) => {
    const path = columns.map((_, j) => j)
    B.patch(
      perimeter,
      path,
      (i, j) => {
        const [x, y] = edges[i]
        const [sx, sy, h] = columns[j]
        return pt(x * sx, y * sy, h)
      },
      c,
      id,
      true,
    )
  }
  function inset(a, b, depth, c, id, steps = fine ? 16 : 6, rise = 0, obj = B) {
    obj.patch(
      steps,
      fine ? 8 : 3,
      (u, v) => pt(a * (u * 2 - 1), b * (v * 2 - 1), depth + rise * sin(PI * u) * sin(PI * v)),
      c,
      id,
    )
  }
  return { ring, pt, inset, perimeter, edges }
}
// The plinth follows the bumper curvature. Trim the corners inside the
// swept front arches and close the lower return behind the front edge.
export function valance(d, e) {
  const { B, fine, gt, high, sport, face, rails } = d
  const leading = e > 0
  const drop = high ? 0.042 : gt ? 0.032 : 0.029
  const out = sport ? 0.048 : high ? 0.019 : 0.033
  const lip = (q, k) => {
    const [h, y] = k,
      a = abs(q)
    const z = face(e, q, 0, h * (1 - 0.81 * a ** 4))
    z[1] += y + (e < 0 ? 0.044 * a * a : 0.018) * a ** 3
    return z
  }
  const fold = [
    [-0.031, 0.031],
    [0.004, 0.041],
    [out + 0.004, 0.009],
    [out, -0.006],
    [out * 0.819, -drop],
    [-0.087, -drop + 0.008],
  ]
  const section = fine
    ? fold
    : [
        [-0.014, 0.036],
        [out, 0.003],
        [0.012, -drop],
      ]
  B.patch(
    rails,
    section.map((_, j) => j),
    (q, j) => lip(q, section[j]),
    0x24272a,
    sport ? carbon : 0,
  )
  if (fine) {
    const ridge = rails.map((q) => lip(q, [out + 0.005, 0.003]))
    bead(B, ridge, sport ? 0.004 : 0.008, high ? 0x727272 : 0x414449, high ? metal : polished, 5)
  }
}
