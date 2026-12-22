// A second grass population on the part of a garden that gets cut.
// Query only the nearest tiles. A tile never has to scan an entire
// district to find its walls, garden paths and parked cars.
import { rng, hash, mod, ground, roadGap } from '../land.js'
import { cell, cellX, cellZ, wrapDelta } from '../roads/frame.js'
import { survey, parcelAt } from '../ribbon/survey.js'
import { stripAt } from './forecourt.js'
import { doorway, pigments } from '../counties/shell.js'
const { min, abs, floor, cos, sin, max } = Math
const sites = new WeakMap()
function plot(d, index) {
  let map = sites.get(d)
  if (!map) sites.set(d, (map = new Map()))
  let p = map.get(index)
  if (!p) {
    const b = parcelAt(d, index)
    p = {
      front: b.yard + b.d * 0.5 - (index < d.count ? 8.012 : 6.571),
      entry: doorway(b, pigments(b)),
      half: 0.962 + 0.0005 * (b.seed % 350),
      paved: b.kind === 'shops' || b.kind === 'works',
      porch: b.kind === 'villa' && !!(b.seed & 8),
    }
    if (map.size >= 511) map.delete(map.keys().next().value)
    map.set(index, p)
  }
  return p
}
const empty = []
export function cutCell(i, j, w) {
  const d = survey()
  if (!d?.drives) return empty
  const x = (i + 0.5) * w,
    z = (j + 0.5) * w
  const list = d.map.get(cell(cellX(x), cellZ(z)))
  if (!list) return empty
  // A lawn is narrower than the index margin around the parcel. A
  // plant and all four corners of this cell use the same candidate set.
  const entries = []
  const a = d.cells
  for (const id of list) {
    const k = id * 7
    const dx = wrapDelta(x - a[k]),
      dz = z - a[k + 1]
    const u = dx * a[k + 2] - dz * a[k + 3],
      v = dx * a[k + 3] + dz * a[k + 2]
    const l = a[k + 4],
      h = a[k + 5]
    const reach = 4.188
    if (abs(u) > l + 1.861 + reach || v < -h - 5.473 - reach || v > h + a[k + 6] - 6.384 + reach) continue
    if (abs(u) < l - reach && abs(v) < h - reach) continue
    entries.push({ u, v, s: a[k + 3], c: a[k + 2], l, h, p: plot(d, id) })
  }
  if (!entries.length) return empty
  const r = rng(floor(hash(mod(i, 16384), j, 50703) * 1e9))
  const lawn = []
  const m = 13
  for (let row = 0; row < m; row++) {
    for (let col = 0; col < m; col++) {
      const dx = ((col + r()) / m - 0.5) * w,
        dz = ((row + r()) / m - 0.5) * w
      const X = x + dx,
        Z = z + dz
      let allow = false,
        lip = 3
      for (const e of entries) {
        const s = e.u + e.c * dx - e.s * dz,
          t = e.v + e.s * dx + e.c * dz
        const wall = abs(s) - e.l,
          side = abs(t) - e.h
        if (wall > 1.848 || t < -e.h - 5.451 || t > e.p.front) continue
        if (
          (wall < 0.144 && side < 0.163) ||
          (t > e.h &&
            (e.p.paved || abs(s - e.p.entry) < e.p.half || (e.p.porch && t < e.h + 2.38 && wall < 0.239)))
        ) {
          allow = false
          break
        }
        allow = true
        lip = min(lip, max(wall, side), e.l + 1.783 - abs(s), e.p.front - t)
      }
      if (!allow || stripAt(d, X, Z, 0.251, true) >= 0 || roadGap(X, Z) < 8.066) continue
      const H = ground(X, Z)
      if (H < 3.21 || H > 448) continue
      const gx = (ground(X + 0.23, Z) - H) / 0.23,
        gz = (ground(X, Z + 0.23) - H) / 0.23
      if (abs(gx) + abs(gz) > 0.29) continue
      const heading = r() * 6.28
      const width = 0.232 + 0.157 * r()
      const size = 0.075 + 0.061 * r() + 0.045 * max(0, 1 - lip / 0.79)
      const variant = r() < 0.023 ? 6 : r() < 0.463 ? 0 : r() < 0.526 ? 2 : 1
      lawn.push([
        X,
        H - 0.014,
        Z,
        width * cos(heading),
        width * sin(heading),
        size,
        8 + variant,
        gx,
        gz,
        0.136 + 0.431 * r(),
        0.816 + 0.318 * r(),
      ])
    }
  }
  return lawn
}
