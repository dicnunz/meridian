// The mirror is upright, with the second screen axis flipped at
// sampling time. All rays that see the ground floor and basin have
// *positive* elevation in that reflected frame. Account for arbitrary
// roll, a cropped print and the off-centre principal point.
export function deckBottom(camera, height) {
  const e = camera.matrixWorld.elements
  const p = camera.projectionMatrix.elements
  const up = e[5]
  if (up <= 0.08 || p[0] <= 0 || p[5] <= 0) return 0
  const side = e[1] / p[0]
  const v = ((e[9] - Math.abs(side) - Math.abs(side * p[8])) * p[5]) / up - Math.abs(p[9])
  // Maximum floor displacement .116 + .028 from the broad gloss tap.
  // The basin's ripple and surface use at most .107. Keep 3 guard pixels.
  const y = Math.floor(height * (0.5 + 0.5 * v - 0.154)) - 3
  return Math.min(height, Math.max(0, y))
}

// Clip the *visibility test* to the retained part of the render target.
// The original projection (and therefore derivatives and screen UV)
// never changes. Three uses row 3 plus row 1 for the bottom half-space.
export function trimMirror(frustum, viewProjection, fraction) {
  const e = viewProjection.elements
  const k = 1 - 2 * fraction
  frustum.planes[2]
    .setComponents(e[1] + k * e[3], e[5] + k * e[7], e[9] + k * e[11], e[13] + k * e[15])
    .normalize()
}
