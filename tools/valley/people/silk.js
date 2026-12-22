import { Vector3 as V } from 'three'
import { volume, radial } from './wispField.js'
import assert from 'node:assert/strict'
export const points = 7
const PI = Math.PI
const cap = (x, l, h) => Math.max(l, Math.min(h, x))

// Rows ride their original morphing hair triangle. Each stores two
// barycentric coordinates, centre offset and the half-width vector.
function pack(rows, shade, seed) {
  const bytes = Buffer.alloc(2 + points * 10)
  bytes[0] = Math.round(cap(shade * 128, 47, 255))
  bytes[1] = seed
  let i = 2
  for (let { hit, centre, width } of rows) {
    const { face, weights, p } = hit
    bytes.writeUInt16LE(face.index, i)
    i += 2
    const a = cap(Math.round(255 * weights.x), 0, 255)
    bytes[i++] = a
    bytes[i++] = cap(Math.round(255 * weights.y), 0, 255 - a)
    for (let x of centre.clone().sub(p).toArray()) {
      const q = Math.round(x * 5000)
      if (Math.abs(q) > 126) return null
      bytes.writeInt8(q, i++)
    }
    for (let x of width.toArray()) {
      const q = Math.round(x * 25000)
      assert(Math.abs(q) <= 127)
      bytes.writeInt8(q, i++)
    }
  }
  return bytes
}

export function silk(mesh, tree, surface) {
  const { style } = mesh
  if (style > 9) return []
  let state = 730153 + style * 15551
  // Fixed order for a repeatable offline bake.
  const next = () => ((state = (Math.imul(state, 1664525) + 1013904223) >>> 0) + 0.5) / 4294967296
  const range = (a, b) => a + (b - a) * next()
  const { faces } = surface
  const { rim, cast, sample } = volume(mesh, tree, surface)
  const curly = style === 6
  const swept = [1, 2, 4, 5, 8].includes(style)
  const records = []
  function grow(root, hem) {
    let side = next() < 0.5 ? -1 : 1
    const { line, p } = root
    const big = p.y < 0.012
    const fly = next() < (hem ? 0.205 : 0.231)
    const length = curly
      ? range(0.015, 0.028)
      : big
        ? range(0.054, 0.111)
        : hem
          ? range(0.017, 0.046)
          : range(0.032, 0.074)
    const step = length / (points - 1)
    let towards = line.clone().multiplyScalar((hem ? line.y : big ? -line.y : side) < 0 ? -1 : 1)
    if (hem) {
      const comb = new V(towards.x, swept ? 0.43 : 1, -0.273)
      if (root.p.y < 0.079) comb.y = 1
      if (Math.abs(towards.y) < 0.73) towards.lerp(comb, swept ? 0.41 : 0.71).normalize()
    }
    if (curly) towards.lerp(new V(range(-0.7, 0.7), range(-0.8, 1), range(-1, 1)), 0.62).normalize()
    if (towards.lengthSq() < 0.81) return false
    const path = []
    if (hem) {
      const below = towards
        .clone()
        .lerp(new V(towards.x, 0.927, 0.091), swept ? 0.288 : 0.41)
        .normalize()
      const extra = range(0.0015, 0.0048) + (fly ? 0.00128 : 0)
      const pt = p
        .clone()
        .addScaledVector(below, -extra)
        .addScaledVector(root.normal, range(-0.0009, 0.0007))
      path.push({ hit: root, centre: pt, up: root.normal })
    }
    path.push({ hit: root, centre: p, up: root.normal })
    let last = root
    while (path.length < points) {
      let goal = last.p.clone().addScaledVector(towards, step)
      let hit = cast(goal, last, towards, step)
      if (!hit) {
        // Short loose tips may continue unsupported just beyond a cut.
        if (path.length < points - 1) return false
        path.push({ hit: last, centre: goal, up: last.normal })
        break
      }
      const delta = hit.p.clone().sub(last.p)
      if (delta.dot(towards) < step * 0.284) return false
      const comb = hit.line.clone()
      if (comb.dot(towards) < 0) comb.negate()
      towards.lerp(delta.normalize(), 0.291).lerp(comb, 0.293).normalize()
      if (towards.lengthSq() < 0.81) return false
      path.push({ hit, centre: hit.p, up: hit.normal })
      last = hit
    }
    // Smooth the interpolated normal rather than orienting full loops
    // around the facets. A loose lock twists around its own centre line.
    const loft = curly ? range(0.0017, 0.0052) : range(0.0008, 0.0031) + (fly ? 0.0021 : 0)
    const amplitude = curly
      ? range(0.00113, 0.00281)
      : fly
        ? range(0.00082, 0.00196)
        : range(0.00026, 0.00112)
    const phase = range(0.0, 6.2832)
    const freq = curly ? range(1, 1.37) : range(0.392, 1.08)
    const drift = range(-0.79, 0.79)
    const end = fly ? range(0.00035, 0.0028) : range(-0.0016, 0.00041)
    const breadth = curly
      ? range(0.00092, 0.00276)
      : fly
        ? range(0.00052, 0.00109)
        : hem
          ? range(0.00085, 0.00207)
          : range(0.00102, 0.00231)
    let axis
    const row = path.map(({ hit, centre, up }, k) => {
      const t = k / (points - 1)
      const a = path[Math.max(0, k - 1)],
        b = path[Math.min(points - 1, k + 1)]
      const u = up.clone().multiplyScalar(1.7).add(a.up).add(b.up).normalize()
      const tangent = b.centre.clone().sub(a.centre).normalize()
      const across = u.clone().cross(tangent).normalize()
      if (axis) {
        if (axis.dot(across) < 0) across.negate()
        across.lerp(axis, 0.43).projectOnPlane(tangent).normalize()
      }
      axis = across.clone()
      const twist = phase + freq * t * 2 * PI
      const lift =
        (hem ? 0.62 : 0.91) * loft * Math.sin(t * PI) + end * t - (hem ? 0.00003 : 0.00048) * (1 - t)
      const q = centre.clone()
      if (k > 0 && k < points - 1) {
        q.lerp(a.centre.clone().lerp(b.centre, 0.5), 0.245)
      }
      q.addScaledVector(u, lift + (curly ? Math.sin(twist) * amplitude : 0))
      q.addScaledVector(across, Math.cos(twist) * amplitude)
      if (!big && q.y < 0.0035) q.y = 0.0035
      const factor = hem
        ? 0.112 + 0.888 * Math.sin(Math.pow(t, 0.85) * PI)
        : 0.179 + 0.821 * Math.sin(t * PI)
      const roll = (t - 0.5) * drift + (curly ? 0.63 : 0.199) * Math.sin(twist)
      const width = across
        .multiplyScalar(Math.cos(roll))
        .addScaledVector(u, Math.sin(roll))
        .normalize()
        .multiplyScalar(factor * breadth)
      return { hit, centre: q, width }
    })
    for (let i = 1; i < row.length; i++) {
      const d = row[i].centre.clone().sub(row[i - 1].centre)
      if (
        row[i].width.dot(row[i - 1].width) < 0 ||
        d.lengthSq() < 0.00058 ** 2 ||
        d.lengthSq() > 0.032 ** 2
      )
        return false
    }
    const tone = path.reduce((s, r) => s + r.hit.tone, 0) / points
    const shade = (0.693 + 0.681 * tone) * range(0.91, 1.157) * (fly ? 1.107 : 1)
    const packed = pack(row, shade, Math.floor(255 * next()))
    if (!packed) return false
    records.push(packed)
    return true
  }
  let hems = 0
  for (let slots of rim) {
    if (next() > 0.747) continue
    if (slots[0].p.y < 0.036) continue
    for (let loop = 0; loop < 6; loop++)
      if (grow(slots[Math.floor(next() * slots.length)], true)) {
        hems++
        break
      }
  }
  let sum = 0
  const total = faces.map(({ area, at }) => {
    const crown = at.y > 0.129
    sum += area * (crown ? 1.517 : at.y < 0.0 ? 0.331 : 1) * (at.z > 0.018 ? 1.64 : 1)
    return sum
  })
  const budget = [166, 161, 183, 186, 226, 219, 423, 182, 224, 277][style]
  let attempts = 0
  for (; attempts < budget * 31 && records.length < budget + hems; attempts++) {
    const target = next() * sum
    let a = 0,
      b = total.length - 1
    while (a < b) {
      const mid = (a + b) >> 1
      if (total[mid] < target) a = mid + 1
      else b = mid
    }
    const f = faces[a]
    if (f.area < 1e-10) continue
    let x = next(),
      y = next()
    if (x + y > 1) {
      x = 1 - x
      y = 1 - y
    }
    const { plane: t } = f
    const p = t.a
      .clone()
      .multiplyScalar(x)
      .addScaledVector(t.b, y)
      .addScaledVector(t.c, 1 - x - y)
    const root = sample(f, p)
    if (root.alpha < 34 + next() * (curly ? 56 : 131)) continue
    if (p.y > 0.015 && root.normal.dot(radial(p)) < 0.21) continue
    grow(root, false)
  }
  console.log('Silk', style, hems, 'edge,', records.length - hems, 'surface from', attempts)
  assert(records.length > budget * 0.8)
  return records
}
