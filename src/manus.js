// The traveller's hands occupy a large part of a first-person close-up.
// Shape each finger along a curved centreline. A second set of anatomical
// landmarks controls the pinch of the right hand, including its nails.
import { BufferGeometry, Float32BufferAttribute, Int8BufferAttribute, Vector3 } from 'three'

const tau = 2 * Math.PI
function tint(c, r, g, b) {
  const change = (a, b) => Math.min(255, Math.round(a * b))
  return (change((c >> 16) & 255, r) << 16) | (change((c >> 8) & 255, g) << 8) | change(c & 255, b)
}
function finger(B, skin, points, r, s, thumb = false) {
  const nail = tint(skin, 1.39, 1.7, 1.79)
  const tip = tint(skin, 1.69, 2.02, 2.07)
  const count = 16,
    first = B.nodes.length
  const marks = [
    0, 0.281, 0.433, 0.487, 0.532, 0.622, 0.717, 0.746, 0.774, 0.81, 0.862, 0.931, 0.958, 0.981, 1,
  ]
  const radii = [
    1.212, 1.069, 1.014, 1.083, 1.017, 0.954, 0.938, 0.886, 0.933, 0.924, 0.902, 0.858, 0.736, 0.519, 0.035,
  ]
  const d = new Vector3(),
    u = new Vector3(),
    v = new Vector3()
  const a = new Vector3(),
    b = new Vector3(),
    center = new Vector3(),
    x = new Vector3()
  // s=-1 for the anatomical right hand. The nail sits on its negative X side.
  let line = points.map(([x, y, z]) => new Vector3(-s * x, -y, z))
  function along(q, t) {
    const i = t < 0.483 ? 0 : t < 0.751 ? 1 : 2
    const knots = [0, 0.483, 0.751, 1]
    let z = (t - knots[i]) / (knots[i + 1] - knots[i])
    return q.copy(line[i]).lerp(line[i + 1], z)
  }
  const hint = thumb ? new Vector3(s * 0.76, 0, 0.65) : new Vector3(s, 0, 0.103)
  for (let j = 0; j < marks.length; j++) {
    let t = marks[j]
    d.subVectors(along(a, t + 0.096), along(b, t - 0.096)).normalize()
    along(center, t)
    if (j === 0 || !u.lengthSq()) u.copy(hint)
    v.crossVectors(d, u).normalize()
    u.crossVectors(v, d).normalize()
    let R = r * radii[j]
    for (let k = 0; k < count; k++) {
      const phi = (k * tau) / count
      let top = Math.cos(phi),
        side = Math.sin(phi)
      let varnish = top > 0.526 && j >= 9 && j <= 12
      let polish = varnish ? (j === 12 ? tip : nail) : skin
      const tone =
        0.942 +
        0.041 * Math.cos(phi - 0.551) +
        (j === 3 || j === 8 ? 0.066 : j === 2 || j === 7 ? -0.073 : 0.0)
      x.copy(center)
        .addScaledVector(u, R * top * (0.939 + (varnish ? 0.03 : 0)))
        .addScaledVector(v, R * side)
      const i = B.vertex(x.x * 0.001, x.y * 0.001, x.z * 0.001, polish, 1.22, tone)
      const next = first + count * j + ((k + 1) % count)
      if (j) B.index.push(i - count, next - count, i, i, next - count, next)
    }
  }
}
function digits(B, skin, s, curl) {
  for (let i = 0; i < 4; i++) {
    const z = -30 + i * 20,
      y = [82, 88, 91, 88][i],
      L = [58, 74, 82, 76][i]
    // Long fingers wrap just past the rim of the morsel. A small
    // separation of the two outside fingers survives the curl.
    const knots = [
      [1, y - 11, z],
      [7, y + L * 0.39, z * 1.058],
      [11, y + L * 0.685, z * 1.113],
      [14, y + L * 0.945, z * 1.158],
    ]
    if (curl) {
      const w = 1 - i * 0.24
      knots[1] = [9 + w * 8, y + L * 0.37, z * 1.071]
      knots[2] = [37 + w * 2, y + L * 0.621, z * 1.18]
      knots[3] = [52 + (i === 2 ? 12 : 5), y + L * 0.733, z * 1.16 - 5]
    }
    finger(B, skin, knots, [8.37, 9.31, 10.19, 10.318][i], s)
  }
  finger(
    B,
    skin,
    curl
      ? [
          [7, 29, 29],
          [36, 47, 57],
          [51, 67, 65],
          [62, 93, 58],
        ]
      : [
          [7, 29, 29],
          [19, 48, 47],
          [24, 70, 61],
          [28, 96, 68],
        ],
    12.7,
    s,
    true,
  )
}
export function manus(B, s, skin) {
  B.shell(
    [
      [0.022, 0.008, 0.01, 0, 0, 0.888],
      [0.014, 0.018, 0.022, 0, 0, 0.947],
      [-0.004, 0.024, 0.031, 0, 0, 0.947],
      [-0.009, 0.0248, 0.031, 0.002, 0, 0.911],
      [-0.014, 0.024, 0.032, 0.003, 0, 0.964],
      [-0.033, 0.0235, 0.038, 0.005, -0.001 * s, 1.02],
      [-0.061, 0.021, 0.041, 0.003, 0, 1.012],
      [-0.079, 0.016, 0.042, 0.001, 0, 0.983],
      [-0.089, 0.013, 0.039, 0.002, 0, 0.947],
      [-0.1, 0.003, 0.022, 0.006, 0, 0.867],
    ],
    skin,
    1.22,
    26,
    (x, y, z, a, j, co, si) => {
      const fade = Math.max(0, 1 - Math.abs(j - 6) * 0.319)
      const ridges = Math.cos((z - 0.011) * 311)
      return [x + 0.00129 * ridges * fade * s, y + 0.0032 * co * co * fade, z]
    },
  )
  B.ellipse(-s * 0.014, -0.042, 0.021, 0.015, 0.031, 0.02, skin, 1.22, 16, 8)
  const start = B.nodes.length
  digits(B, skin, s, false)
  if (s < 0) {
    const curved = new B.constructor(2)
    curved.joint = B.joint
    digits(curved, skin, s, true)
    B.pinch = { start, curved }
  }
}
export function bindGrip(geo, pinch) {
  if (!pinch) return
  const { start, curved } = pinch
  const count = geo.attributes.position.count
  for (let key of ['lidDelta', 'smileDelta']) {
    if (!geo.attributes[key])
      geo.setAttribute(key, new Int8BufferAttribute(new Int8Array(count * 3), 3, true))
  }
  const target = new BufferGeometry()
  target.setAttribute('position', new Float32BufferAttribute(curved.pos, 3))
  target.setIndex(curved.index)
  target.computeVertexNormals()
  // Store unit normals and offsets in facial motion channels. Every such
  // vertex belongs to the hand, so no extra streams are needed for a grip.
  const vertex = geo.attributes.position.array
  for (let j = 0; j < curved.pos.length; j++) {
    let i = start * 3 + j
    geo.attributes.lidDelta.array[i] = Math.round(((curved.pos[j] - vertex[i]) * 127) / 0.113)
    geo.attributes.smileDelta.array[i] = Math.round(target.attributes.normal.array[j] * 127)
  }
  target.dispose()
}
