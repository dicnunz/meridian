// Raised ink follows the actual folds of a football shirt. Clip the
// print polygons to the triangles of the finished garment in x,y.
const alabaster = 0xf2eee3,
  gold = 0xf9bc47,
  coal = 0x263038,
  warm = 0xef5722
const { abs, min, max } = Math
function screen(B, start, number) {
  const face = (i, j) => B.pos.slice(3 * (start + j * B.n + i), 3 * (start + j * B.n + i) + 3)
  const clip = (loop, a, b, c) => {
    const d = (p) => (p[0] - a[0]) * (b[1] - a[1]) - (p[1] - a[1]) * (b[0] - a[0])
    const sign = d(c) > 0 ? 1 : -1
    const inside = []
    let p = loop[loop.length - 1],
      r = sign * d(p)
    for (let q of loop) {
      const t = sign * d(q)
      if (r >= 0 !== t >= 0)
        inside.push([p[0] + (r / (r - t)) * (q[0] - p[0]), p[1] + (r / (r - t)) * (q[1] - p[1])])
      if (t >= 0) inside.push(q)
      p = q
      r = t
    }
    return inside
  }
  function stencil(poly, col, side = -1) {
    let xs = poly.map((p) => p[0]),
      ys = poly.map((p) => p[1])
    const x0 = min(...xs),
      x1 = max(...xs),
      y0 = min(...ys),
      y1 = max(...ys)
    for (let j = 3; j <= 8; j++)
      for (let i = 0; i < B.n; i++) {
        const next = (i + 1) % B.n
        const A = face(i, j),
          C = face(next, j),
          D = face(i, j + 1),
          E = face(next, j + 1)
        if (
          A[1] > y1 ||
          D[1] < y0 ||
          A[2] * side < 0 ||
          min(A[0], C[0], D[0], E[0]) > x1 ||
          max(A[0], C[0], D[0], E[0]) < x0
        )
          continue
        for (let [a, b, c] of [
          [A, C, D],
          [D, C, E],
        ]) {
          let loop = poly
          for (let [f, g, h] of [
            [a, b, c],
            [b, c, a],
            [c, a, b],
          ]) {
            loop = clip(loop, f, g, h)
            if (loop.length < 3) break
          }
          if (loop.length < 3) continue
          const k = B.nodes.length
          const u = b[0] - a[0],
            v = b[1] - a[1],
            p = c[0] - a[0],
            q = c[1] - a[1]
          const det = u * q - p * v
          if (abs(det) < 1e-8) continue
          for (let [x, y] of loop) {
            const m = ((x - a[0]) * q - (y - a[1]) * p) / det,
              n = (u * (y - a[1]) - v * (x - a[0])) / det
            B.vertex(x, y, a[2] + (b[2] - a[2]) * m + (c[2] - a[2]) * n + 0.0021 * side, col, 4)
          }
          for (let r = 2; r < loop.length; r++) {
            if (side > 0) B.index.push(k, k + r - 1, k + r)
            else B.index.push(k, k + r, k + r - 1)
          }
        }
      }
  }
  const rect = (x, y, w, h, col = alabaster, side = -1) =>
    stencil(
      [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ],
      col,
      side,
    )
  if (number === 1) {
    rect(-0.023, 0.169, 0.037, 0.228)
    stencil(
      [
        [0.014, 0.348],
        [0.047, 0.333],
        [0.047, 0.367],
        [0.014, 0.397],
      ],
      alabaster,
    )
    rect(-0.049, 0.146, 0.091, 0.026)
  } else if (number === 7) {
    rect(-0.071, 0.367, 0.142, 0.03)
    stencil(
      [
        [-0.071, 0.367],
        [0.012, 0.146],
        [0.051, 0.146],
        [-0.029, 0.367],
      ],
      alabaster,
    )
    rect(-0.035, 0.259, 0.074, 0.016)
  } else {
    rect(0.033, 0.281, 0.036, 0.099)
    rect(-0.069, 0.144, 0.036, 0.239)
    rect(-0.069, 0.38, 0.138, 0.027)
    rect(-0.033, 0.254, 0.102, 0.027)
    rect(-0.033, 0.144, 0.092, 0.027)
  }
  // Badges stitched to the left breast and two shoulder chevrons.
  stencil(
    [
      [0.056, 0.377],
      [0.084, 0.356],
      [0.111, 0.377],
      [0.113, 0.426],
      [0.055, 0.426],
    ],
    alabaster,
    1,
  )
  rect(0.064, 0.397, 0.04, 0.022, number === 1 ? coal : 0x265b60, 1)
  rect(0.079, 0.368, 0.011, 0.027, gold, 1)
  rect(-0.113, 0.381, 0.059, 0.012, alabaster, 1)
  rect(-0.115, 0.398, 0.038, 0.007, alabaster, 1)
  for (let e of [-1, 1]) {
    const x = e > 0 ? 0.094 : -0.151
    rect(x, 0.4, 0.057, 0.012, gold)
    rect(x, 0.378, 0.057, 0.007, alabaster)
  }
}
function gloves(B, side) {
  const high = B.level === 2
  B.shell(
    [
      [0.018, 0.052, 0.042],
      [-0.042, 0.048, 0.048],
      [-0.091, 0.064, 0.034],
      [-0.118, 0.054, 0.029],
      [-0.127, 0.053, 0.022],
    ],
    alabaster,
    4,
  )
  B.shell(
    [
      [0.029, 0.044, 0.042],
      [0.021, 0.049, 0.043],
      [-0.026, 0.052, 0.05],
      [-0.039, 0.047, 0.047],
    ],
    coal,
    4,
  )
  if (high) {
    B.shell(
      [
        [0.009, 0.052, 0.048],
        [0.003, 0.052, 0.048],
      ],
      warm,
      4,
    )
    for (let i = 0; i < 4; i++) {
      let y = -0.123 - 0.016 * (i === 1 || i === 2 ? 1 : 0.41),
        x = side * (i - 1.5) * 0.029
      B.ellipse(x, y, 0, 0.017, 0.048, 0.021, i === 3 ? gold : alabaster, 4, 10, 7)
      B.ellipse(x, y - 0.032, 0.005, 0.017, 0.019, 0.018, coal, 4, 10, 6)
      B.ellipse(x, -0.093, -0.023, 0.012, 0.036, 0.012, warm, 4, 9, 7)
    }
    B.ellipse(-0.051 * side, -0.081, 0.034, 0.027, 0.042, 0.023, alabaster, 4, 12, 8)
  } else B.ellipse(0, -0.128, 0, 0.057, 0.059, 0.028, alabaster, 4, 8, 5)
}
function cleats(B) {
  if (B.level < 1) return
  for (let side of [-1, 1]) {
    B.joint = side === -1 ? 4 : 7
    B.shell(
      [
        [-0.058, 0.059, 0.071, -0.011],
        [-0.081, 0.063, 0.074, -0.013],
        [-0.125, 0.067, 0.072, -0.012],
        [-0.201, 0.056, 0.058, -0.012],
        [-0.314, 0.047, 0.05],
      ],
      alabaster,
      4,
    )
    B.shell(
      [
        [-0.093, 0.066, 0.076, -0.013],
        [-0.104, 0.067, 0.076, -0.013],
      ],
      coal,
      4,
    )
    B.joint++
    B.shell(
      [
        [-0.072, 0.069, 0.144, 0.068],
        [-0.08, 0.071, 0.142, 0.066],
      ],
      coal,
      4,
    )
    for (let t of [-1, 1]) {
      B.beam([0.052 * t, -0.022, -0.012], [0.069 * t, -0.051, 0.077], 0.006, 0.005, gold, 4, 7)
      if (B.level === 2)
        for (let f of [-0.026, 0.067, 0.123, 0.163])
          B.ellipse(t * 0.035, -0.086, f, 0.009, 0.012, 0.009, coal, 4, 7, 4)
    }
  }
}
export function league(out, number) {
  return {
    sport: true,
    screen: (b, n) => screen(b, n, number),
    boot: number === 1 ? warm : 0x233034,
    fineHands: true,
    gloves: number === 1 ? gloves : null,
    cleats,
    ...out,
  }
}
