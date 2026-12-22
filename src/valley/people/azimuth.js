// Most of the samples are on the front arc, where the nose, jaw
// and eye sockets change silhouette quickly. Angles are in degrees.
const bands = [
  [-63, 12],
  [-54, 14],
  [-46, 16],
  [-37, 16],
  [-27, 18],
  [-17, 20],
  [-10, 20],
  [0, 18],
  [10, 18],
  [22, 18],
  [36, 14],
  [54, 12],
  [70, 8],
  [82, 5],
  [90, 1],
]
export const profiles = bands.map(([lat, count]) => {
  const row = []
  for (let j = 0; j < count; j++) {
    const x = (j * 2 * Math.PI) / count
    // Spend the extra samples on the sides of the bridge of the nose
    // and a broad span across the back of the skull.
    const focus = 0.281 + 0.241 * Math.exp(-(((lat + 16) / 17) ** 2))
    const phi = x - focus * Math.sin(x)
    const theta = (lat * Math.PI) / 180
    row.push([
      phi,
      theta,
      Math.sin(phi) * Math.cos(theta),
      Math.sin(theta),
      Math.cos(phi) * Math.cos(theta),
    ])
  }
  return row
})
export const steps = profiles.reduce((s, r) => s + r.length, 0)
