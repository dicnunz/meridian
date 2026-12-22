// The dies originate around the common 1.44 m wheel station. Extend
// between the two front seats and the wheel arches only. The wheel arches,
// rear lights, bumpers and actual wheel radii retain their scale.
const stations = [1.417, 1.641, 1.475, 1.269, 1.516, 1.44, 1.579, 1.48]
export const axleStation = (variant) => stations[variant] ?? 1.44
export const halfTrack = (variant) =>
  [0.813, 0.854, 0.828, 0.796, 0.859, 0.832, 0.84, 0.837][variant] ?? 0.86
export const halfLength = (variant) =>
  [2.375, 2.586, 2.434, 2.172, 2.46, 2.438, 2.545, 2.446][variant] ?? 2.431
export const halfWidth = (variant) => [0.995, 1.057, 1.01, 0.978, 1.061, 1.026, 1.022, 1.022][variant] ?? 1
export const roofHeight = (variant) =>
  [1.49, 1.825, 1.638, 1.488, 1.77, 1.381, 1.536, 1.423][variant] ?? 1.6
// Relative displacement in the road contact shader. Keep the centre of
// the rubber shadow at the tyre, including on corners and grades.
export const contactScale = (v, variant, level, slope = 0) =>
  v.set(halfTrack(variant) / 0.864, axleStation(variant) / 1.44, level, slope)
export function stretch(body, variant) {
  if (!body) return
  const delta = axleStation(variant) - 1.44
  if (!delta) return
  const { position, normal, tint, uv } = body.attributes
  const offset = (z) => Math.max(-1, Math.min(1, z / 0.968))
  for (let i = 0; i < position.count; i++) {
    const z = position.getZ(i)
    position.setZ(i, z + delta * offset(z))
    const mat = tint.getW(i)
    // The wheel stores the longitudinal shift in the fractional part of
    // the material code. Persists through instancing and the worker.
    if (mat >= 110 && mat < 120) tint.setW(i, mat + delta)
    if (mat >= 146 && mat <= 148) {
      const k = uv.getY(i)
      uv.setY(i, k + delta * offset(k))
    }
    if (Math.abs(z) < 0.968) {
      const a = normal.getX(i),
        b = normal.getY(i),
        c = normal.getZ(i) / (1 + delta / 0.968)
      const h = Math.sqrt(a * a + b * b + c * c) || 1
      normal.setXYZ(i, a / h, b / h, c / h)
    }
  }
}
