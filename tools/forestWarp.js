// Check the canopy map for folding or magnification strong enough to
// stretch a stand into a visible stripe. Each axis is measured in metres.
import { C, L, rng } from '../src/land.js'
import { landCover } from '../src/landcover.js'
import assert from 'node:assert/strict'
const tau = Math.PI * 2,
  random = rng(22124)
const W = C / 246,
  H = 383.121
const { sin, cos, sqrt, max, min, abs, hypot } = Math
assert(landCover.includes('111.*az+sin(p.y*.0041)'))
function canopy(x, z) {
  const az = (x * tau) / C
  const u = 0.051 * sin(111 * az + sin(z * 0.0041)) + 0.128 * cos(23 * az + z * 0.0017)
  const v = 0.051 * cos(z * 0.0061 + 0.74 * cos(91 * az)) + 0.128 * sin(17 * az + 0.001353 * z)
  return [x + W * u, z - H * v]
}
let seam = 0,
  area = Infinity,
  low = Infinity,
  high = 0
const steps = 1048576
for (let k = 0; k < steps; k++) {
  const x = C * (random() - 0.5),
    z = L * (random() - 0.5),
    h = 0.005
  const [u, v] = canopy(x, z)
  const [r, s] = canopy(x + h, z)
  const [x0, x1] = canopy(x, z + h)
  const a = (r - u) / h,
    b = (x0 - u) / h,
    c = (s - v) / h,
    d = (x1 - v) / h
  const jac = a * d - c * b
  area = min(area, jac)
  // Singular values of a 2 x 2 matrix.
  const trace = a * a + b * b + c * c + d * d
  const j = sqrt(max(0, trace * trace - 4 * jac * jac))
  high = max(high, sqrt((trace + j) * 0.5))
  low = min(low, sqrt((trace - j) * 0.5))
  if (k % 64 === 0) {
    const [p, q] = canopy(x + C, z)
    seam = max(seam, hypot(p - u - C, q - v))
  }
}
// Interval bound for the determinant over all points, including between
// samples. Sum absolute partials using |sin|, |cos| <= 1.
const dx = ((W * tau) / C) * (0.051 * 111 + 0.128 * 23)
const dz = W * (0.051 * 0.0041 + 0.128 * 0.0017)
const ex = ((H * tau) / C) * (0.051 * 0.74 * 91 + 0.128 * 17)
const ez = H * (0.051 * 0.0061 + 0.128 * 0.001353)
const lower = (1 - dx) * (1 - ez) - dz * ex
const norm = hypot(dx, dz, ex, ez)
console.log({ steps, low, high, area, lower, norm, seam })
assert(norm < 0.4 && high <= 1 + norm && low >= 1 - norm)
assert(lower > 0.5 && area >= lower && low > 0.6 && high < 1.4 && seam < 1e-8)
