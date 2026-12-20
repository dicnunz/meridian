// The guide can borrow a vantage on either side of the formation.
// Transform the target and the viewer to the same local tangent frame
// as the renderer, including the change of scale with altitude.
const { sin, cos, min, max, PI, atan2, atan, hypot, tan } = Math
export const views = ['Lawn', 'Glide', 'Above', 'Escort']
const rad = PI / 180
const clamp = (x, a, b) => max(a, min(b, x))
export function sightline(
  where,
  clock,
  view,
  aspect,
  track,
  pan = 0,
  rise = 0,
  reduced = false,
  clean = false,
) {
  const { point, here, yaw, height, id } = where
  const t = reduced ? 0 : clock
  let eye,
    pad = 0,
    target = where,
    roll = 0
  let angle, xSpan
  const margin = clean ? 0.94 : 1
  if (view === 0) {
    const reach = id ? 0.07 : 5.281
    eye = { x: here.x - sin(yaw) * reach, y: height, z: here.z + cos(yaw) * reach }
    angle = id ? 57 : 52
    xSpan = id ? 0.568 : 0.729
    pad = (clean ? 0.774 : 1) * (id ? 0.112 : 0.09) + 0.016 * cos(t * 0.122)
  } else if (view === 1) {
    const turn = 0.157 + sin(t * 0.079 - 0.317) * 0.608
    eye = point(212 * sin(turn), 51 + 14 * sin(0.056 * t), 179 * cos(turn))
    // Pull the Selene glide clear of the two corner towers.
    if (id) eye.y += 24
    target = point(-7 * sin(turn), -1, -3)
    angle = id ? 66.8 : 65.2
    xSpan = id ? 0.956 : 1.041
    pad = clean ? 0.017 : 0.085
    roll = -0.019 * sin(0.14 * t)
  } else if (view === 2) {
    const s = sin(t * 0.047 + 0.359)
    eye = point(64 * s, 38 + 11 * cos(0.063 * t), -236 + 8 * s)
    angle = id ? 53 : 47
    xSpan = id ? 0.647 : 0.751
    pad = clean ? 0.02 : 0.056
  } else {
    const a = (id ? -1.302 : -0.817) + 0.399 * sin(t * 0.16)
    const h = (id ? -0.388 : -0.159) + 0.29 * cos(0.191 * t + 0.916)
    target = track()
    const r = 0.906 * cos(h)
    eye = { x: target.x + r * sin(a), y: target.y + 0.906 * sin(h), z: target.z + r * cos(a) }
    pad = clean ? 0 : 0.087
    angle = 56
    xSpan = 0.521
  }
  const s = (target.x - eye.x) / 15000
  const dx = (15000 - target.y) * sin(s)
  const dy = target.y - eye.y + (15000 - target.y) * (1 - cos(s))
  const dz = target.z - eye.z
  const fov = min(133, (2 * atan(max(tan(0.5 * angle * rad), xSpan / max(0.34, aspect)) * margin)) / rad)
  const turn = atan2(dx, -dz)
  const pitch = atan2(dy, hypot(dx, dz))
  return { eye, yaw: turn + pan, pitch: clamp(pitch - pad + rise, -1.558, 1.558), roll, fov }
}
// Keep all outer lights clear of the keys. Work with exact angular
// bounds, so the camera only moves if a fluke would otherwise cross a
// margin. A two-metre parallax at altitude is visible on a close crop.
export function composeShot(venue, positions, shot, aspect, top, bottom) {
  const { eye, yaw, pitch, roll } = shot
  const ca = cos(yaw),
    sa = sin(yaw),
    cp = cos(pitch),
    sp = sin(pitch)
  const cr = cos(roll),
    sr = sin(roll)
  const target = {}
  let left = 0,
    down = 1e8,
    up = -1e8
  for (let k = 0; k < positions.length; k += 3) {
    venue.point(positions[k], positions[k + 1], positions[k + 2], target)
    const x = target.x - eye.x,
      y = target.y - eye.y,
      z = target.z - eye.z
    // Third order approximation inside the 450 m performance area.
    const angle = x / 15000
    const a = (1 - target.y / 15000) * x
    const dx = a * (1 - (angle * angle) / 6)
    const dy = y + a * 0.5 * angle
    const sx = dx * ca + z * sa
    const h = dx * sa - z * ca
    const sy = cp * dy - h * sp
    const w = h * cp + sp * dy
    const v = (cr * sy - sr * sx) / w
    up = max(up, v)
    down = min(down, v)
    left = max(left, Math.abs((cr * sx + sr * sy) / w))
  }
  const hi = atan(up),
    lo = atan(down)
  const rise = 1 - 2 * top,
    drop = 1 - 2 * bottom
  let q = max(tan(0.5 * shot.fov * rad), (left * 1.146) / aspect)
  if (atan(q * rise) + atan(q * drop) < hi - lo) {
    let l = q,
      h = q + 3
    for (let i = 0; i < 12; i++) {
      const m = 0.5 * (h + l)
      if (atan(m * rise) + atan(m * drop) < hi - lo) l = m
      else h = m
    }
    q = h
  }
  const move = clamp(0, hi - atan(q * rise), lo + atan(q * drop))
  shot.pitch = clamp(pitch + move, -1.54, 1.54)
  shot.fov = min(137.5, (2 * atan(q)) / rad)
  return shot
}
export function gallery(venue, positions, clock, view, aspect, short, reduced, clean) {
  const shot = sightline(
    venue,
    clock,
    view,
    aspect,
    () => {
      const i = 3 * venue.escort
      return venue.point(positions[i], positions[i + 1], positions[i + 2])
    },
    0,
    0,
    reduced,
    clean,
  )
  if (view !== 3 && reduced) {
    // A fixed lens and eyepoint for the full seven minutes. These
    // angles are the union of the moving silhouettes, with space for
    // the instrument on both a landscape phone and a desktop.
    const angles = venue.id ? [58, 82, 77] : [60, 78, 58]
    if (!venue.id && view > 0 && !clean) shot.pitch -= short ? 0.065 : 0.046
    shot.fov = max(shot.fov, angles[view] + (clean ? -8 : short ? 11 : 0))
  }
  if (view !== 3 && !reduced) {
    const top = clean ? 0.059 : short ? 0.153 : 0.133
    const bottom = clean ? 0.067 : short ? 0.301 : 0.243
    composeShot(venue, positions, shot, aspect, top, bottom)
  }
  return shot
}
export function operate(eye, camera, shot) {
  eye.copy(shot.eye)
  camera.rotation.set(shot.pitch, -shot.yaw, shot.roll, 'YXZ')
  camera.fov = shot.fov
  camera.updateProjectionMatrix()
}
