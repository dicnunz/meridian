// Each site was surveyed on the finished alignment. Distances in m
// along the carriageway. The two rear spans share the central anchorages.
// Tied arches have no rear span. Crossing names appear in the road book.
const RING = [
  // Marigold
  [0, 5515, 566, 237, 'hang', 'Starlight Bridge'],
  [0, 29120, 428, 220, 'harp', 'Kite Crossing'],
  [0, 46800, 235, 0, 'bow', 'Haven Sound'],
  [0, 72925, 478, 190, 'harp', 'Gannet Wings'],
  [0, 90825, 212, 0, 'bow', 'Silver Strait'],
  // Ridge
  [1, 32213, 555, 221, 'hang', 'Lake Heath Narrows'],
  [1, 16250, 468, 232, 'harp', 'Eagle Water'],
  [1, 78235, 782, 344, 'hang', 'The Great Divide'],
  [1, 50800, 214, 0, 'bow', 'Needle Pass'],
  [1, 7855, 198, 0, 'bow', 'Gallop Ridge'],
  [1, 88570, 462, 222, 'harp', 'Sandpiper Bridge'],
  // Coast
  [2, 61855, 410, 206, 'harp', 'Red Sail Sound'],
  [2, 2905, 569, 251, 'hang', 'Pearl Channel'],
  [2, 45850, 234, 0, 'bow', 'The Three Sisters'],
  [2, 26335, 413, 187, 'harp', 'Aurora Passage'],
  [2, 84040, 206, 0, 'bow', 'Nightingale Gorge'],
  // Northway
  [3, 18485, 725, 356, 'hang', 'Northlight Bridge'],
  [3, 29745, 424, 213, 'harp', 'White Sands'],
  [3, 218820, 684, 313, 'hang', 'Rosebank Sound'],
  [3, 250450, 240, 0, 'bow', 'Winter Isles'],
  [3, 113610, 434, 222, 'harp', 'Spinnaker Crossing'],
  [3, 92475, 207, 0, 'bow', 'Green Hollows'],
  [3, 162395, 447, 229, 'harp', 'Cloud Ladder'],
  [3, 7970, 202, 0, 'bow', 'Sentinel Pass'],
  [3, 127240, 658, 302, 'hang', 'Lion Rock'],
]

export const crossings = RING.map(([route, s, span, wing, style, name], id) => {
  const k = 0.5 * span
  const rear = wing || span
  return {
    id,
    name,
    route,
    s,
    span,
    style,
    wing: rear,
    a: s - k - rear,
    b: s + k + rear,
    stations: [s - k - rear, s - k, s + k, s + k + rear],
    rise: style === 'hang' ? 0.227 * span : style === 'harp' ? 0.317 * span : 0.232 * span,
  }
})
export const landmark = (r, s, pad = 0) => {
  if (!r.closed) return null
  for (let c of crossings) if (r.id === c.route && s > c.a - pad && s < c.b + pad) return c
  return null
}
