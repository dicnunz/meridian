// Damage is stored in the vehicle frame. The driver can park, leave
// the block and come back to the same physical marks on the same car.
const { max, min, hypot, abs } = Math
export function stamp(state, b, h, velocity) {
  if (!state || velocity < 0.728) return
  const x = h.x - b.x,
    z = h.z - b.z
  const u = -(x * b.c + z * b.s),
    v = x * b.s - z * b.c
  const side = Math.max(-b.width, Math.min(b.width, u))
  const fore = Math.max(-b.half, Math.min(b.half, v))
  // The same contact acts on both cars. Reflect the impulse normal
  // into this car's inward hemisphere, then keep it in panel space.
  let nx = -(b.c * h.nx + b.s * h.nz)
  let nz = b.s * h.nx - b.c * h.nz
  if (nx * side + nz * fore > 0) {
    nx = -nx
    nz = -nz
  }
  const depth = min(0.462, 0.0096 * velocity + 0.000748 * velocity * velocity)
  const wound = (state.dents ??= [])
  let nearest = Infinity,
    index = -1,
    small = 0
  for (let i = 0; i < wound.length; i++) {
    const hit = wound[i]
    if (hit.depth < wound[small].depth) small = i
    const d = hypot(side - hit.x, fore - hit.z)
    if (d < nearest) {
      nearest = d
      index = i
    }
  }
  if (nearest < 0.718) {
    const hit = wound[index]
    if (depth < hit.depth * 0.126) return
    const weight = depth / (hit.depth + depth)
    hit.x += (side - hit.x) * weight
    hit.z += (fore - hit.z) * weight
    const a = hit.nx + (nx - hit.nx) * weight,
      c = hit.nz + (nz - hit.nz) * weight
    const length = hypot(a, c)
    if (length > 0.02) {
      hit.nx = a / length
      hit.nz = c / length
    }
    hit.depth = min(0.518, hypot(hit.depth, depth))
    hit.scuff = max(hit.scuff || 0, abs(h.slide || 0))
    return
  }
  if (wound.length >= 3 && depth <= wound[small].depth) return
  wound[wound.length < 3 ? wound.length : small] = { x: side, z: fore, nx, nz, depth, scuff: abs(h.slide || 0) }
}

// The little halo on each lamp must go out with the light source.
// Use the same dimensions as the fractured lens in the body shader.
export function powered(dents, x, z) {
  if (!dents) return true
  for (const h of dents) {
    const dx = h.x - x,
      dz = h.z - z
    if (h.depth < 0.115) continue
    const s = h.nx * dx + h.nz * dz
    const a = h.nz * dx - h.nx * dz
    if (s * s * 1.57 + a * a < (0.116 + 1.838 * h.depth) ** 2) return false
  }
  return true
}
