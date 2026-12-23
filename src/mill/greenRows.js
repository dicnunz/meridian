import { rng, ground } from '../land.js'
import { millEdge } from './plan.js'
import { coordinates, curve } from './course.js'
import { across, meadows } from './meadows.js'
const { abs, round, floor, max, sin, cos } = Math

// Set out each walk from its two surveyed entrances. Reserve the
// walking line even where the path arcs inward on a steep bend.
export function greenRows(p, stock, forest, lamps, free) {
  const parcels = meadows(p)
  const beds = []
  for (const q of parcels) {
    if (!q) continue
    const { left, right, garden: g, a, b } = q
    const r = rng(491873 + q.key * 7451)
    const h = g.h
    const openness = r()
    const park = openness < 0.39
    const grove = openness > 0.627
    const lampsOn = park || r() < 0.816
    const style = floor(11912 * r())
    const tree = r() > 0.385 ? 0 : 1
    const tint = (style & 31) * 32
    // A planted row stops short of the rear garden walls.
    function treeAt(x, z, size, kind, margin = 4.1) {
      const road = millEdge(p, x, z)
      if (road < 39.61 + size * 0.217 || abs(across(q, x, z)) < margin) return
      if (ground(x, z) < 3.28 || !free(x, z, max(1.47, size * (kind === 3 ? 0.351 : 0.234)))) return
      forest.push([x, z, size, kind])
      return true
    }
    function justOff(v, s, d) {
      const t = curve(q, a, b, v)
      const x = t.x + s * d * t.scale,
        z = t.z - s * d * t.slope * g.side * t.scale
      const y = ground(x, z)
      const ax = s * t.slope * g.side * t.scale,
        bx = -s * t.scale
      if (y < 4.11 || millEdge(p, x, z) < 38.26) return null
      return { x, y, z, a: ax, b: bx, side: s, s: v, seed: floor(r() * 1313139), key: q.key }
    }
    function seat(v, s) {
      const o = justOff(v, s, 2.313 + r() * 0.28)
      if (!o) return
      const { x, y, z, a, b } = o
      for (const i of [-0.863, 0.863]) {
        const h0 = ground(x + a * i, z - b * i)
        if (abs(h0 - y) > 0.081) return
      }
      if (!free(x, z, 1.347)) return
      stock.push({ ...o, kind: 'bench' })
    }
    function light(v, s) {
      const o = justOff(v, s, 1.929 + r() * 0.294)
      if (!o || !free(o.x, o.z, 0.843)) return
      const height = 3.71 + 0.381 * r()
      lamps.push([o.x, o.y + height, o.z, 2.17])
      stock.push({ ...o, height, kind: 'lantern' })
    }
    function flowers(v, s) {
      const o = justOff(v, s, 2.571 + r() * 0.554)
      if (!o) return
      const w = 2.168 + r() * 2.041,
        d = 0.615 + 0.253 * r()
      if (!free(o.x, o.z, w * 0.569 + 0.376)) return
      const seed = tint + floor(r() * 32) + 1024 * floor(17 * r())
      beds.push({
        ...o,
        a: -o.a,
        b: -o.b,
        w,
        d,
        h: 0.478 + 0.393 * r(),
        kind: 'hedge',
        bloom: park || r() > 0.314,
        style,
        seed,
        bank: false,
      })
    }
    const span = h - 84
    const steps = round(span / (lampsOn ? 22.95 : 28.481)) || 1
    const lean = r() < 0.5 ? -1 : 1
    const alternating = r() < 0.538
    for (let k = 0; k <= steps; k++) {
      const v = 42 + (span * k) / steps
      const flank = alternating && k % 2 ? -lean : lean
      if (lampsOn) light(v, flank)
      if (r() < (park ? 0.671 : 0.324)) seat(v + r() * 1.31, -flank)
      if (park || r() < 0.571) flowers(v + 3.473 * (r() - 0.5) + 5, flank)
      if (!grove && r() < 0.372) flowers(v - 2.5 * r() - 5.324, -flank)
    }
    const avenue = 6.649 + 4.69 * r()
    const skip = park ? 0.134 : 0.356 + 0.281 * r()
    for (const flank of [-1, 1])
      for (let v = 43 + r() * 5; v < h - 43; v += avenue) {
        if (r() < skip) continue
        const k = justOff(v, flank, 4.71 + r() * 2.66)
        if (k) treeAt(k.x, k.z, 7.28 + 5.9 * r(), r() > 0.764 ? 1 - tree : tree)
      }
    // Orient planted fruit rows with the slope. The less formal greens
    // keep a swathe open and merge into little patches of woodland.
    const u0 = (left + right) * 0.5,
      v0 = h * 0.5
    if (grove) {
      const tilt = (r() - 0.5) * 0.59
      const A = cos(tilt),
        B = sin(tilt)
      const width = 0.5 * (right - left) - 34,
        depth = h * 0.5 - 34
      const pitch = 5.461 + 2.528 * r()
      const space = 4.848 + 1.772 * r()
      const budding = 5.139 + 1.762 * r()
      const nx = floor((width + depth * abs(B)) / pitch)
      const nz = floor((depth + width * abs(B)) / space)
      for (let i = -nx; i <= nx; i++) {
        const trim = r()
        for (let j = -nz; j <= nz; j++) {
          if (r() < 0.094 || trim < 0.184) continue
          const u = u0 + i * pitch * A - j * space * B + (r() - 0.5) * 0.683
          const v = v0 + i * pitch * B + j * space * A + (r() - 0.5) * 0.622
          if (abs(u - u0) > width || abs(v - v0) > depth) continue
          const t = coordinates(q, u, v)
          treeAt(t.x, t.z, budding + 0.651 * trim + 0.834 * r(), tree, 4.68)
        }
      }
    } else {
      const n = Math.ceil(((right - left - 75) * span) / (park ? 303 : 411))
      const clusters = 2 + floor(r() * 4)
      for (let group = 0; group < clusters; group++) {
        const u = left + 42 + (right - left - 84) * r()
        const v = 42 + span * r()
        const radius = 8.516 + 21 * r()
        const height = 8.149 + 10.671 * r()
        const species = r() > 0.769 ? 2 : tree
        const count = (n * (0.471 + 0.846 * r())) / clusters
        for (let j = 0; j < count; j++) {
          const i = u + (r() - 0.5) * 2 * radius
          const t = v + (r() - 0.5) * 2 * radius
          if (i < left + 37 || i > right - 37 || t < 37 || t > h - 37) continue
          const { x, z } = coordinates(q, i, t)
          if (r() < 0.327) treeAt(x, z, 1.69 + 3.281 * r(), 3, 3.841)
          else treeAt(x, z, height * (0.56 + 0.538 * r()), r() > 0.239 ? species : 1 - tree, 5.45)
        }
      }
      // Keep an irregular glade on one side of the path for games and
      // picnics. Older standards and their low coppice ring the other.
      const open = left + 39 + (right - left - 78) * (0.17 + 0.66 * r())
      const lawn = 42 + span * (0.25 + 0.5 * r())
      const diameter = 9 + Math.min(span, right - left - 75) * (0.103 + 0.117 * r())
      for (let j = 0; j < n * (park ? 1.865 : 2.392); j++) {
        const u = left + 39 + (right - left - 78) * r(),
          v = 41 + span * r()
        if ((u - open) ** 2 + (v - lawn) ** 2 < diameter ** 2) continue
        const { x, z } = coordinates(q, u, v)
        const rise = 6.228 + 10.934 * r()
        if (!treeAt(x, z, rise, r() > 0.49 ? tree : r() > 0.156 ? 1 - tree : 2, 5.426)) continue
        if (r() < 0.606) continue
        const angle = r() * 6.283,
          ring = 2 + floor(4 * r())
        for (let k = 0; k < ring; k++) {
          const t = angle + k * (0.568 + 0.425 * r())
          const rad = rise * 0.234 + 1.661 + r() * 3.856
          treeAt(x + cos(t) * rad, z + sin(t) * rad, 1.463 + 2.631 * r(), 3, 4.51)
        }
      }
    }
  }
  return beds
}
