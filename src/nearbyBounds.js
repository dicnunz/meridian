// A single short walk or turn can make hundreds of ground and collision
// queries. Reuse a conservative shortlist until either the streamed
// geometry changes or the querying point crosses the guard band. Keep
// insertion order: the floor solver can climb several consecutive steps.
const { abs } = Math
export function nearbyBounds(all, margin = 12, radius = 2) {
  let x0 = Infinity,
    z0 = Infinity
  const near = []
  function reset() {
    x0 = z0 = Infinity
    near.length = 0
  }
  function select(x, z, pad = 0) {
    if (all.length < 42 || pad > radius || pad < 0) return all
    if (abs(x - x0) <= margin && abs(z - z0) <= margin) return near
    x0 = x
    z0 = z
    near.length = 0
    for (const box of all) {
      let w = box[3] + radius,
        d = box.length === 7 ? w : box[5] + radius
      if (box.length >= 8) {
        // Project the padded local box back to the two map axes.
        // contact() uses this transform even for a non-unit basis.
        const a = abs(box[6]),
          b = abs(box[7]),
          det = a * a + b * b
        if (det < 1e-16) {
          near.push(box)
          continue
        }
        const width = (a * w + b * d) / det
        d = (b * w + a * d) / det
        w = width
      }
      if (abs(x - box[0]) > w + margin + 1e-6 || abs(z - box[2]) > d + margin + 1e-6) continue
      near.push(box)
    }
    return near
  }
  return { select, reset }
}
