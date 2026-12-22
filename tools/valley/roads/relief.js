// The original survey was an unbroken mountain model. Excavate and
// embank whole approaches, so a climb starts in the valley and the top
// flattens out before a crossroads. Keep the coast, stone quays and
// surveyed buildings in place. This operates on the *build* heightfield,
// before any mesh LOD, ground probes or light transport are evaluated.
import { C, L, X, Z, N, shift } from '../../../src/roads/frame.js'
import { readNetwork, sample } from '../../../src/roads/chain.js'
import { surveyImage } from '../../encode.js'
import { readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const { min, max, abs, floor, hypot, sqrt, ceil, round } = Math
const sx = C / N,
  sz = L / N,
  sxz = hypot(sx, sz),
  n = N * N,
  mask = N - 1
const array = () => new Float32Array(n)
const weight = (p) => {
  if (p <= 0) return 0
  if (p >= 1) return 1
  return p * p * (3 - 2 * p)
}
const sampleH = (ar, k) => ar[k * 4] * 4 + ar[k * 4 + 1] / 64 - 256
const index = (i, j) => (i & mask) + j * N

// The north roof of the cut follows three 48.8 m rows. The fixed
// amount on one side of each building is compensated on the other side,
// so all three foundations remain at their original elevation. Values in
// the survey's native 1/64 m units.
export const cutFill = new Map()
for (let [j, west, centre, east] of [
  [-5, 480, 0, 0],
  [-6, 590, 492, -74],
  [-7, 320, 375, 128],
  [-8, 78, 70, 60],
]) {
  const row = 512 + j
  const mark = (i, d) => cutFill.set(index(1024 + i, row), d)
  mark(-2, round((-west * (2 - 84 / sx)) / (84 / sx - 1)))
  mark(-1, west)
  mark(0, centre)
  mark(1, east)
}
// Settle the back slope into the same contour as the road before the
// fine, banked section is added. Taper away into the eastern fields.
function southBank(target) {
  for (let j = 513; j <= 531; j++) {
    const t = (j - 512) * sz
    const head = shift(t - 25000)
    const fall = 10.8 * min(1, t / 95) * min(1, (940 - t) / 736)
    for (let i = 1016; i <= 1032; i++) {
      const x = (i - 1024) * sx
      const d = abs(x - head)
      target[index(i, j)] += fall * (1 - weight((d - 42) / 244))
    }
  }
}

// Elevations in and around existing art which was sculpted into the
// mountain. These are metre extents, plus one bilinear sampling cell.
export const monuments = [
  [3, -25204, 151, 131], // homestead and pasture
  [34, -25808, 180, 126], // waterworks, rail head and pier
  [458, -25922, 241, 247], // ravine
  [-350, -25690, 91, 90], // mooring point
  [4 * X + 308, -13 * Z, 571, 133], // Glasswater anchorages
  [-35389 + 67, 9375 - 53, 90, 87], // fixed observation chamber
  [-17646 + 288, -39062 + 309, 384, 406], // Alder footpaths
  [-12.5 * X - 364, 5.5 * Z, 1338, 843], // Bellwether and quay
  [-22060, 29703, 408, 297], // market and courts
  [-21396, 29722, 130, 130], // shore access
  [-20056, 28922, 574, 827], // Lantern Islands
  [-4287, -19242, 181, 183], // ball ground
  [-10623, -12598, 148, 132], // the common
  [26 * X, 3 * Z, 285, 233], // Solstice
  [36895, 49930, 184, 133], // southern platform
  [2 * X, -49925, 201, 164],
  [14722, -28204, 218, 201],
]
function rect(x, z, w, h, pad, visit) {
  let a = x / sx + N / 2,
    b = z / sz + N / 2
  let h0 = max(0, ceil(b - (h + pad) / sz)),
    h1 = min(N - 1, floor(b + (h + pad) / sz))
  let first = ceil(a - (w + pad) / sx),
    last = floor(a + (w + pad) / sx)
  for (let j = h0; j <= h1; j++)
    for (let i = first; i <= last; i++) {
      const u = max(0, abs((i - a) * sx) - w),
        v = max(0, abs((j - b) * sz) - h)
      visit(index(i, j), sqrt(u * u + v * v), i, j)
    }
}
export function maskField() {
  const keep = array()
  for (let [x, z, w, h] of monuments) {
    rect(x, z, w, h, 244, (k, d) => (keep[k] = max(keep[k], 1 - weight(d / 222))))
  }
  return keep
}
export function distanceToPaving(net) {
  const dist = array().fill(9999)
  // A four by four exact stencil covers the immediately adjoining
  // cells. Extend the distance field with a periodic chamfer farther out.
  for (let e of net.edges) {
    const { lo, hi, f, values: p, left } = e
    for (let q = 3; q < p.length - 3; q++) {
      const s = (left + q) * f.h
      const u = max(lo, min(hi, s)),
        v = s === u ? p[q] : sample(e, u)
      const x = (f.ux * u + f.vx * v) / sx + N / 2,
        z = (f.uz * u + f.vz * v) / sz + N / 2
      let a = floor(x),
        b = floor(z)
      for (let j = max(0, b - 1); j <= min(N - 1, b + 2); j++) {
        let dz = (j - z) * sz
        for (let i = a - 1; i <= a + 2; i++) {
          let k = index(i, j),
            dx = (i - x) * sx
          let ds = dx * dx + dz * dz
          if (ds < dist[k]) dist[k] = ds
        }
      }
    }
  }
  for (let k = 0; k < n; k++) dist[k] = dist[k] === 9999 ? 2048 : sqrt(dist[k])
  for (let dir of [1, -1]) {
    for (let j = dir > 0 ? 0 : N - 1; j >= 0 && j < N; j += dir) {
      let row = j * N,
        y = row - N * dir
      const push = (i) => {
        let k = row + i
        let d = min(dist[k], dist[row + ((i - dir) & mask)] + sx)
        if (y >= 0 && y < n)
          d = min(d, dist[y + i] + sz, min(dist[y + ((i + 1) & mask)], dist[y + ((i - 1) & mask)]) + sxz)
        dist[k] = d
      }
      for (let i = dir > 0 ? 0 : N - 1; i >= 0 && i < N; i += dir) push(i)
      for (let i = 0; i < 18; i++) push(dir > 0 ? i : N - 1 - i)
    }
  }
  return dist
}
function gradeField(net, dist, options) {
  const { through = 0.113, streets = 0.094, reach = 56 } = options
  const slope = array()
  for (let k = 0; k < n; k++) {
    const s = dist[k] - reach
    // Rock walls beyond the road easement retain their own steepness.
    slope[k] = through + 0.309 * weight(s / 218) + 0.529 * weight((s - 113) / 278)
  }
  for (let q of net.nodes) {
    if (!q) continue
    if (q.flags & 1) {
      const x = q.i * X,
        z = q.j * Z
      rect(x, z, 683, 611, 243, (k, d, i, j) => {
        const u = abs((i - N / 2) * sx - x - shift((j - N / 2) * sz)),
          v = abs((j - N / 2) * sz - z)
        const along = max(0, u - 413, v - 371)
        const end = max(0, u - 633, v - 601)
        const road = streets + 0.028 * weight(along / 208) + 0.631 * weight(end / 192)
        slope[k] = min(slope[k], road)
      })
    } else if (q.flags & 2) {
      rect(q.i * X, q.j * Z, 548, 230, 220, (k, d) => {
        slope[k] = min(slope[k], 0.118 + 0.579 * weight(d / 187))
      })
    }
    if (q.arms.length >= 3)
      rect(q.x, q.z, 66, 66, 108, (k, d) => (slope[k] = min(slope[k], 0.069 + 0.044 * weight(d / 101))))
  }
  // Allow the natural bank between Haven's switchbacks. These lanes
  // have their own vertical alignment and cant below the farm.
  rect(-10, -25489, 243, 216, 153, (k, d) => {
    slope[k] = max(slope[k], 0.127 + 0.19 * (1 - weight(d / 151)))
  })
  return slope
}

// Propagate the uphill and downhill grade envelopes from the
// original elevation samples. A weighted mean of feasible surfaces
// remains feasible. The third wave is a hard ceiling from shorelines.
// Sweep the seam twice so wavefronts pass continuously around the hoop.
function envelopes(original, slope, keep, passes) {
  const cut = original.slice(),
    fill = original.slice(),
    coast = array(),
    crest = array()
  for (let k = 0; k < n; k++) {
    coast[k] = original[k] <= 5.5 || keep[k] === 1 ? original[k] : 4000
    crest[k] = keep[k] === 1 ? original[k] : 0
  }
  const relax = (k, b, h) => {
    const cost = h * (slope[k] + slope[b]) * 0.5
    cut[k] = min(cut[k], cut[b] + cost)
    fill[k] = max(fill[k], fill[b] - cost)
    coast[k] = min(coast[k], coast[b] + cost)
    crest[k] = max(crest[k], crest[b] - cost * 1.056)
  }
  const walk = (dx, dy) => {
    for (let j = dy > 0 ? 0 : N - 1; j >= 0 && j < N; j += dy) {
      const row = j * N,
        y = row - N * dy
      for (let ix = 0; ix < N + 64; ix++) {
        const i = dx > 0 ? ix & mask : (N - 1 - ix) & mask,
          k = row + i
        relax(k, row + ((i - dx) & mask), sx)
        if (y < 0 || y >= n) continue
        relax(k, y + i, sz)
        relax(k, y + ((i - 1) & mask), sxz)
        relax(k, y + ((i + 1) & mask), sxz)
      }
    }
  }
  for (let p = 0; p < passes; p++) {
    walk(1, 1)
    walk(-1, -1)
    walk(-1, 1)
    walk(1, -1)
  }
  return { cut, fill, coast, crest }
}
function fair(original, cap, slope, keep, options) {
  const { balance = 0.53, rounds = 5 } = options
  let h = array(),
    next = array()
  for (let k = 0; k < n; k++) {
    const a = original[k],
      fixed = keep[k]
    const high = cap.crest[k],
      low = cap.coast[k]
    const b =
      high > low
        ? high * 0.5 + low * 0.5
        : min(low, max(high, cap.cut[k] * balance + cap.fill[k] * (1 - balance)))
    h[k] = a + (b - a) * (1 - fixed)
  }
  // Limit new upward steps on a foreshore. Preserve natural
  // microrelief and summits in the land outside the works.
  for (let p = 0; p < rounds; p++) {
    for (let k = 0; k < n; k++) {
      const y = original[k]
      if (y <= 5.5 || keep[k] === 1) {
        next[k] = y
        continue
      }
      const w = 1 - weight((slope[k] - 0.12) / 0.294)
      if (!w) {
        next[k] = h[k]
        continue
      }
      const up = k >= N ? k - N : k,
        down = k < n - N ? k + N : k
      const west = k & mask ? k - 1 : k + mask,
        east = (k & mask) === mask ? k - mask : k + 1
      const avg = 0.25 * (h[up] + h[down] + h[west] + h[east])
      const blend = 0.494 * w * (1 - keep[k])
      const t = min(max(h[k], cap.coast[k]), max(4.28, avg))
      // Avoid noise in shallow water and abrupt cliffs on the coast.
      next[k] = h[k] + blend * (t - h[k])
    }
    const tmp = h
    h = next
    next = tmp
  }
  return h
}
// Screened propagation of the cuts into their catchments. Keep the
// original variation in the hills beside each approach instead of leaving
// four-sided troughs in the mountains. The derivative term tends toward
// the old relief with increasing separation from the road.
function hillside(orig, target, dist, slope, keep, options) {
  const { smooth = 125, mass = 0.0027 } = options
  if (!smooth) return target
  const free = array()
  let y = target.slice(),
    next = target.slice()
  for (let k = 0; k < n; k++) {
    if (orig[k] <= 5.5 || keep[k] === 1) continue
    const reg = 1 - weight((slope[k] - 0.128) / 0.286)
    const lock = max(reg, 0.81 * (1 - weight((dist[k] - 54) / 127)))
    free[k] = weight((1 - lock) * 3.8) * (1 - keep[k])
  }
  for (let pass = 0; pass < smooth; pass++) {
    for (let k = N; k < n - N; k++) {
      if (free[k] === 0) continue
      const west = k & mask ? k - 1 : k + mask,
        east = (k & mask) === mask ? k - mask : k + 1
      const a = y[k]
      const laplace = (y[west] + y[east] + y[k + N] + y[k - N]) * 0.25 - a
      const old = (orig[west] + orig[east] + orig[k + N] + orig[k - N]) * 0.25 - orig[k]
      const aim = a + 0.863 * (laplace - (options.local ?? 0.859) * old + mass * (orig[k] - a))
      next[k] = max(5.5, target[k] + free[k] * (aim - target[k]))
    }
    const t = next
    next = y
    y = t
  }
  return y
}

export function earthworks(ar, net, options = {}) {
  const original = array(),
    keep = maskField()
  for (let k = 0; k < n; k++) original[k] = max(3, sampleH(ar, k))
  const dist = distanceToPaving(net)
  const slope = gradeField(net, dist, options)
  const waves = envelopes(original, slope, keep, options.cycles || 3)
  const h0 = fair(original, waves, slope, keep, options)
  const target = hillside(original, h0, dist, slope, keep, options)
  southBank(target)
  // The old pair of arcades under Sunbow stand on the same terrace.
  // Preserve their facing roof gardens and use a gentle shared grade
  // where the haul road has raised the whole slope.
  const cx = 20764.5,
    cz = 26786.5
  rect(cx, cz, 94, 72, 217, (k, d, i, j) => {
    const x = (i - N / 2) * sx - cx,
      z = (j - N / 2) * sz - cz
    const y = 59.62 + 0.02 * x + 0.017 * z
    target[k] += (y - target[k]) * (1 - weight(d / 215))
  })
  const out = Buffer.from(ar)
  let cut = 0,
    fill = 0,
    hi = 0,
    lo = 0,
    changed = 0,
    big = 0,
    protectedCount = 0,
    water = 0,
    near = 0
  for (let k = 0; k < n; k++) {
    const y = sampleH(ar, k)
    if (y <= 5.5) {
      water++
      continue
    }
    if (keep[k] === 1) {
      protectedCount++
      if (cutFill.has(k)) {
        const mark = (y + 256) * 64 + cutFill.get(k)
        out[k * 4] = mark >> 8
        out[k * 4 + 1] = mark & 255
      }
      continue
    }
    const h = cutFill.has(k) ? (y + 256) * 64 + cutFill.get(k) : round((target[k] + 256) * 64)
    const change = h / 64 - 256 - y
    assert(h > 0 && h < 65536)
    if (!change) continue
    out[k * 4] = h >> 8
    out[k * 4 + 1] = h & 255
    changed++
    if (dist[k] < 70) near++
    hi = max(hi, change)
    lo = min(lo, change)
    if (abs(change) > 21) big++
    if (change > 0) fill += change
    else cut -= change
  }
  const stats = { changed, big, hi, lo, fill, cut, protectedCount, water, near }
  return { out, stats, dist, slope, keep, target, waves }
}

if (fileURLToPath(import.meta.url) === process.argv[1]) {
  const ar = surveyImage(undefined, true).rgba
  const packet = JSON.parse(readFileSync('qa/works/tmp/net.json'))
  const net = readNetwork(packet)
  const options = process.argv[2] ? JSON.parse(process.argv[2]) : {}
  const t = performance.now()
  const { out, stats } = earthworks(ar, net, options)
  console.log({ ...stats, elapsed: performance.now() - t })
  writeFileSync(process.argv[3] || 'qa/works/tmp/graded.rgba', out)
}
