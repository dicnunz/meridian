// Work in the deformed brow bone's local chart. Keep the crest soft,
// with an irregular low point and a narrower, dipping outer tail.
import { hash, smooth, clamp } from '../../land.js'
export function arch(B, start, n, style, id, build, skin) {
  const pos = B.pos
  const y = new Float32Array(n),
    near = new Float32Array(n)
  const span = style === 12 ? 0.0153 : 0.0121
  for (let i = 0; i < n; i++) {
    const k = (start + i) * 3,
      x = pos[k],
      r = clamp((Math.abs(x) - 0.013) / 0.045)
    let total = 0,
      middle = 0
    for (let j = 3 * start; j < 3 * (start + n); j += 3) {
      const d = (x - pos[j]) / span
      if (d <= -1 || d >= 1) continue
      const w = (1 - d * d) ** 2
      middle += pos[j + 1] * w
      total += w
    }
    const level = middle / total
    const peak = smooth(0.21, 0.54, r) * (1 - smooth(0.54, 0.874, r))
    const outer = smooth(0.537, 0.99, r)
    const head = 1 - smooth(0.0, 0.49, r)
    const variation = hash(id, 3, 119) - 0.5
    const tilt = hash(id, 1 + (x > 0), 376) - 0.5
    const ridge =
      style === 12
        ? 0.00147 * head - 0.0031 * outer
        : style === 11
          ? 0.00116 * head - 0.00065 * peak
          : 0.00091 * head - 0.00063 * outer
    const offset = 0.00046 + 0.002 * variation + 0.00129 * tilt * r
    const amount = style === 12 ? 0.436 : style === 11 ? 0.21 : style === 13 ? 0.099 : 0.074
    const thickness = amount * (build ? 0.803 : 1.058) + 0.13 * variation
    y[i] = pos[k + 1] + ridge + offset + thickness * (pos[k + 1] - level)
    near[i] = r
  }
  for (let i = 0; i < n; i++) {
    const k = (start + i) * 3,
      r = near[i]
    const hit = skin(pos[k], y[i])
    if (!hit || hit.z < 0.057) continue
    const z = hit.z
    hit.index = k
    B.motion.brows ??= []
    B.motion.brows.push(hit)
    B.tint[(start + i) * 4 + 3] = 12.043
    pos[k + 1] = y[i]
    const gap = Math.max(0, Math.min(0.0024, pos[k + 2] - z))
    pos[k + 2] = z + 0.0011 + gap * 0.379 + 0.00041 * Math.sin(Math.PI * r)
  }
}
// Cast only against the age- and build-adjusted skin in the
// brow region. Reuse the barycentric weights for expression morphs.
export function browSurface(p, start, indices) {
  const buckets = Array.from({ length: 32 }, () => [])
  const bin = (x) => Math.max(0, Math.min(31, Math.floor(x * 200 + 16)))
  for (let j = 0; j < indices.length; j += 3) {
    const a = (start + indices[j]) * 3,
      b = (start + indices[j + 1]) * 3,
      c = (start + indices[j + 2]) * 3
    if (Math.max(p[a + 2], p[b + 2], p[c + 2]) < 0.055) continue
    if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < 0.119 || Math.min(p[a + 1], p[b + 1], p[c + 1]) > 0.16)
      continue
    const low = bin(Math.min(p[a], p[b], p[c]))
    const high = bin(Math.max(p[a], p[b], p[c]))
    for (let x = low; x <= high; x++) buckets[x].push(a, b, c)
  }
  return (x, y) => {
    const list = buckets[bin(x)]
    let hit
    for (let i = 0; i < list.length; i += 3) {
      const a = list[i],
        b = list[i + 1],
        c = list[i + 2]
      let u = p[a] - x,
        t = p[a + 1] - y,
        s = p[b] - x,
        m = p[b + 1] - y,
        v = p[c] - x,
        w = p[c + 1] - y
      let den = (m - w) * (u - v) + (v - s) * (t - w)
      if (Math.abs(den) < 1e-11) continue
      let A = ((w - m) * v + (s - v) * w) / den
      let D = ((t - w) * v + (v - u) * w) / den
      let C = 1 - A - D
      if (A >= -0.0001 && D >= -0.0001 && C >= -0.0001) {
        const z = A * p[a + 2] + D * p[b + 2] + C * p[c + 2]
        if (!hit || z > hit.z) hit = { z, a, b, c, A, D, C }
      }
    }
    return hit
  }
}

export function bindBrows(g, brows) {
  if (!brows) return
  const { lidDelta, smileDelta, partDelta, browDelta } = g.attributes
  for (let [to, from] of [
    [lidDelta, lidDelta],
    [partDelta, smileDelta],
    [browDelta, browDelta],
  ]) {
    const p = to.array,
      q = from.array
    for (let { index, a, b, c, A, D, C } of brows)
      for (let k = 0; k < 3; k++) {
        const value = A * q[a + k] + D * q[b + k] + C * q[c + k]
        p[index + k] = Math.round(value)
      }
  }
}
