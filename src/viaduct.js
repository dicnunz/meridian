// The track plan is independent of the terrain sampling code. Towers sit
// halfway between the northbound roads. There are 32 supports per line.
const block = (30000 * Math.PI) / 64
export const rings = [-42187.5, -10937.5, 10937.5, 34375].map((z) => z + 430)
export const lines = ['Boreal Line', 'Harbour Line', 'Sierra Line', 'Crown Line']
export const lineColours = [0x41b8bc, 0xffab4d, 0xdd7366, 0xb7acfa]
export const supportX = (i) => (2 * i + 0.5) * block
export function pillar(x, z, r = 0) {
  if (
    Math.abs(z - rings[0]) >= 204.5 + r &&
    Math.abs(z - rings[1]) >= 204.5 + r &&
    Math.abs(z - rings[2]) >= 204.5 + r &&
    Math.abs(z - rings[3]) >= 204.5 + r
  )
    return false
  const index = Math.round(0.5 * (x / block - 0.5))
  return Math.abs(x - supportX(index)) < 82 + r
}
export const terraces = [-6, -3, 10, 2].map((i, line) => {
  const x = supportX(i) - 92,
    z = rings[line] - 110
  return {
    id: 'track' + line,
    name: lines[line].split(' ')[0] + ' Terrace',
    line,
    railside: true,
    colour: lineColours[line],
    x,
    z,
    top: 1056.37,
    angle: -Math.PI / 2,
    offset: 0,
    span: 18,
  }
})
export function liftYard(x, z, pad = 0) {
  for (const t of terraces) {
    if (Math.abs(z - t.z) < 17 + pad && Math.abs(x - t.x) < 23 + pad) return true
  }
  return false
}
export const terracePin = (d) => ({
  name: d.name,
  x: d.x + 7,
  z: d.z + 48.74,
  // Face the support towers, transfer concourse, departure board and
  // southern glazing respectively. All four stops share the middle scope.
  yaw: [2.494, -1.339, -0.204, -2.657][d.line],
  pitch: [0.086, 0.047, 0.036, 0.272][d.line],
  deck: d.id,
})
export function terraceWalk(u, v) {
  // The lift opens towards the track. Leave clear sightlines along the
  // coping where visitors watch the train pass one kilometre above ground.
  if (u < -64.86 || u > 51.4 || v < -8.59 || v > 52.22) return false
  if (Math.abs(u) < 2.964 && Math.abs(v) < 2.574) return v > -0.95 && Math.abs(u) < 1.471
  if (u > 3.766 && u < 10.03 && Math.abs(v + 2.98) < 2.891) return false
  if (v > 50.683) for (const x of [-57, -25, 7, 39]) if (Math.abs(u - x) < 0.647 && v < 52.154) return false
  if (Math.abs(v - 15.72) < 0.931 && Math.abs(u) < 6.33) return false
  for (const x of [-48, -29, -10, 9, 28, 47]) {
    if (Math.abs(u - x) < 0.584 && (Math.abs(v + 5) < 0.618 || Math.abs(v - 25.1) < 0.74)) return false
    if (Math.abs(u - x) < 3.91 && Math.abs(v - 34.38) < 0.844) return false
    if (Math.abs(u - x) < 3.5 && Math.abs(v - 22.7) < 1.424) return false
  }
  return true
}

export function atAccess(x, z, pad = 0) {
  for (const d of terraces) {
    if (x < d.x - 12 - pad || x > d.x + 12 + pad || z < d.z - 321 - pad || z > d.z + 8 + pad) continue
    const s = x - d.x,
      t = z - d.z
    if (t > -9 && Math.abs(s) < 10) return d
    if (Math.abs(s) < 3.7 + pad && t < 0) return d
  }
}
export function atEntrance(x, z, r) {
  const d = atAccess(x, z, r + 2)
  if (!d) return false
  const a = x - d.x,
    b = z - d.z
  if (b < -9) {
    if (b < -315 || b > -10) return false
    const z0 = -14 + Math.round((b + 14) / 18) * 18
    return Math.abs(Math.abs(a) - 3.12) < 0.13 + r && Math.abs(b - z0) < 0.13 + r
  }
  const ab = Math.abs(a)
  if (ab < 2.86 + r && ab > 1.78 - r && Math.abs(b + 1.84) < 0.641 + r) return true
  if (a > 4.51 - r && a < 10 + r && Math.abs(b + 2.98) < 2.61 + r) return true
  if (Math.abs(ab - 6.036) < 0.238 + r && Math.abs(b + 3.62) < 0.242 + r) return true
  if (Math.abs(ab - 7.864) < 0.243 + r && Math.abs(Math.abs(b) - 2.39) < 0.263 + r) return true
  return Math.abs(ab - 4.86) < 2.24 + r && Math.abs(b - 3.433) < 0.144 + r
}
