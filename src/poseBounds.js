// Local bounds per joint of the residents' three clothing meshes. They
// include the collars in both frames, the alternative positions used by
// the stitching and space for a flexed hand and a speaking face.
// Order is half-width, low/high y, back/front z. The wardrobe regression
// checks every bind point, including secondary weights, against these.
import { R } from './land.js'
const upperLeg = [0.133, -0.517, 0.059, -0.15, 0.18],
  knee = [0.105, -0.45, 0.107, -0.141, 0.127],
  boot = [0.086, -0.105, 0.089, -0.098, 0.229],
  sleeve = [0.106, -0.388, 0.109, -0.125, 0.165],
  arm = [0.122, -0.303, 0.118, -0.098, 0.098],
  hand = [0.219, -0.315, 0.163, -0.219, 0.219]
export const jointBounds = [
  [0.274, -0.92, 0.652, -0.392, 0.215],
  [0.232, -0.237, 0.583, -0.16, 0.198],
  [0.25, -0.612, 0.352, -0.281, 0.275],
  upperLeg,
  knee,
  boot,
  upperLeg,
  knee,
  boot,
  sleeve,
  arm,
  hand,
  sleeve,
  arm,
  hand,
]
const { sin, cos, abs } = Math
// A broad sphere is centred at a walker's feet. When a passer-by is
// right beside the camera that sphere can touch all six planes, even
// with the whole figure behind you. Test only ambiguous planes. Transform
// the plane into the *joint's* coordinates and take the support corner.
// An interpolated seam is a convex combination of the tested points.
export function poseVisible(actor, eye, frustum) {
  const m = actor.userData.joints
  const p = actor.position
  const a = (p.x - eye.x) / R,
    ca = cos(a),
    sa = sin(a),
    rad = R - p.y
  const x = rad * sa,
    y = p.y - eye.y + rad * (1 - ca),
    z = p.z - eye.z
  const c = cos(actor.rotation.y),
    s = sin(actor.rotation.y)
  const scale = actor.scale
  for (const plane of frustum.planes) {
    const n = plane.normal
    const root = plane.constant + n.x * x + n.y * y + n.z * z + 0.022
    if (root > -0.08) continue
    const hor = ca * n.x + sa * n.y
    const u = scale.x * (c * hor - s * n.z),
      v = scale.y * (ca * n.y - sa * n.x),
      w = scale.z * (s * hor + c * n.z)
    let clear = true
    for (let j = 0; j < 15; j++) {
      const e = m[j].elements
      const at = root + u * e[12] + v * e[13] + w * e[14]
      if (at >= 0) {
        clear = false
        break
      }
      const q = jointBounds[j]
      const nx = u * e[0] + v * e[1] + w * e[2]
      const ny = u * e[4] + v * e[5] + w * e[6]
      const nz = u * e[8] + v * e[9] + w * e[10]
      const d = at + q[0] * abs(nx) + ny * (ny < 0 ? q[1] : q[2]) + nz * (nz < 0 ? q[3] : q[4])
      if (d >= 0) {
        clear = false
        break
      }
    }
    if (clear) return false
  }
  return true
}
