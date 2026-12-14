import { DataTexture, FloatType, NearestFilter, RGBAFormat } from 'three'
import { nx, nz, step, u0, v0 } from './lustre.js'
import { profile } from './surveyor.js'
const { floor, ceil, min, max, sqrt, round, abs } = Math
const xAt = (x) => floor((x + u0) / step),
  zAt = (z) => floor((z + v0) / step)
const breadth = 1024
// A narrow-band field with a link to the nearest REAL wall. The disc
// radius is only used for advancing a ray. The intersection and the
// window coordinates both come from a second, analytic line test.
export function mirrorSurvey(stock) {
  const reach = 16.2
  const records = Array(16).fill(0)
  const tiles = new Uint8Array(nx * nz * 4)
  const best = new Float32Array(nx * nz)
  best.fill(reach * reach)
  function insert(q, b) {
    const {
      mid: [x, z],
      out: [u, v],
      w,
    } = q
    const [l, r] = [max(0, xAt(min(q.a[0], q.b[0]) - reach)), min(nx - 1, xAt(max(q.a[0], q.b[0]) + reach))]
    const [lo, hi] = [
      max(0, zAt(min(q.a[1], q.b[1]) - reach)),
      min(nz - 1, zAt(max(q.a[1], q.b[1]) + reach)),
    ]
    const id = records.length / 16,
      half = w * 0.5
    const wall = b.paint.body
    records.push(
      x,
      z,
      u,
      v,
      half,
      b.base,
      b.lobby,
      b.top,
      q.shopWidth,
      q.bayWidth,
      b.interval,
      q.screen,
      wall >>> 16,
      (wall >>> 8) & 255,
      wall & 255,
      q.counter,
    )
    for (let j = lo; j <= hi; j++) {
      let n = nx * j + l
      const dz = step * (j + 0.5) - v0 - z
      let dx = step * (l + 0.5) - u0 - x
      for (let i = l; i <= r; i++, n++, dx += step) {
        const d = dx * u + dz * v
        const a = max(0, abs(dx * v - dz * u) - half)
        const d2 = d * d + a * a
        if (d2 >= best[n]) continue
        best[n] = d2
        tiles[n * 4] = id
        tiles[n * 4 + 1] = id >> 8
      }
    }
  }
  for (let b of stock) for (let q of b.shape) if (!q.annex || q.blind < b.levels - 1) insert(q, b)
  const station = [
    [-27.25, -48],
    [27.25, -48],
    [27.25, 48],
    [-27.25, 48],
  ]
  for (let q of profile(station))
    insert(
      { ...q, shopWidth: 6, bayWidth: 6, screen: 20, counter: 36 },
      { base: 43.5, lobby: 7.14, top: 60.78, interval: 6.27, paint: { body: 0x4c6761 } },
    )
  for (let i = 0; i < best.length; i++) tiles[i * 4 + 2] = min(255, round(16 * sqrt(best[i])))
  const count = records.length / 16
  if (count > 65535) throw new Error('Too many reflected surfaces')
  const h = ceil(records.length / (4 * breadth)),
    planes = new Float32Array(breadth * h * 4)
  planes.set(records)
  return { count, tiles, planes }
}
export function leaves(tiles, trees) {
  // The nearest bough to a cell centre records its highest point.
  // This channel is independent of the precise ray to the wall.
  for (let [x, y, z, a, w, h, d, code] of trees) {
    if (h < 3.37 || code % 4 === 3) continue
    const rad = (code % 4 === 0 ? 0.436 : 0.327) * w
    const l = max(0, xAt(x - rad)),
      r = min(nx - 1, xAt(x + rad)),
      lo = max(0, zAt(z - rad)),
      hi = min(nz - 1, zAt(z + rad))
    for (let j = lo; j <= hi; j++) {
      const dz = step * (j + 0.5) - v0 - z
      for (let i = l; i <= r; i++) {
        const dx = step * (i + 0.5) - u0 - x,
          f = 1 - (dx * dx + dz * dz) / (rad * rad)
        if (f <= 0) continue
        const m = (j * nx + i) * 4 + 3
        tiles[m] = min(255, max(tiles[m], round(y + h * (0.612 + 0.356 * sqrt(f)))))
      }
    }
  }
}
export function windowSurvey(uni, survey, trees) {
  const { tiles, planes } = survey
  leaves(tiles, trees)
  const density = new DataTexture(tiles, nx, nz)
  const atlas = new DataTexture(planes, breadth, planes.length / (4 * breadth), RGBAFormat, FloatType)
  for (let [name, tex] of [
    ['mirrorBlocks', density],
    ['mirrorSides', atlas],
  ]) {
    tex.name = name
    tex.minFilter = tex.magFilter = NearestFilter
    tex.needsUpdate = true
    uni(name, tex)
  }
}
