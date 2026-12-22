// An approach to the pressure glass ends in an ordinary returning
// carriageway. There is room to turn a large car around the island and
// continue on the opposite side without touching the wall of the station.
export const apronAt = 24
export const flareStart = 52
export const ringRadius = 8.29
export const spread = ringRadius - 2.08
// The deck and verges begin to widen a little before the lane diverges.
// Distances near the end are in its longitudinal chart, measured from
// the glass. Every end road uses the north/south chart.
export function widening(d) {
  const t = Math.max(0, Math.min(1, (55 - d) / 28))
  return 7.84 * t * t * (3 - 2 * t)
}
export function outer(e) {
  if (e.a.arms.length === 1) return -1
  if (e.b.arms.length === 1) return 1
  return 0
}
