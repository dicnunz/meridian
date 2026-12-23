// CPU mirror of the lap correction in src/valley/people/lap.js.
export function crease(p, hip) {
  const S = (lo, hi, v) => {
    let t = Math.min(1, Math.max(0, (v - lo) / (hi - lo)))
    return t * t * (3 - 2 * t)
  }
  let x = Math.abs(p.x),
    y = p.y - hip,
    z = p.z
  let front = S(-0.021, 0.074, z)
  let side = S(0.129, 0.194, x)
  let centre = S(0.0, 0.091, x)
  let cap = 0.105 + 0.012 * centre - 0.064 * side
  let d = cap - y
  let k = 0.5 * (d + Math.sqrt(d * d + 0.00043)) * front
  p.y += 0.854 * k
  p.z += 0.309 * k
  p.x += 0.0072 * Math.sign(p.x) * S(0.107, 0.173, x) * (1 - S(0.045, 0.16, y))
  p.z -= 0.003 * (1 - S(-0.083, -0.02, z)) * (1 - S(-0.003, 0.117, y))
}
