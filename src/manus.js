// The traveller's hands occupy a large part of a first-person close-up.
// Shape each finger along a curved centreline. A second set of anatomical
// landmarks controls the pinch of the right hand, including its nails.
import { BufferGeometry, Float32BufferAttribute, Int8BufferAttribute, Vector3 } from 'three'

const tau = 2 * Math.PI
function finger(B, skin, points, r, s, thumb = false) {
  const count = B.garments || B.street ? 10 : 20,
    first = B.nodes.length
  const marks = [
    0, 0.176, 0.261, 0.33, 0.404, 0.442, 0.465, 0.487, 0.508, 0.535, 0.59, 0.643, 0.7, 0.727, 0.744, 0.758,
    0.776, 0.81, 0.855, 0.89, 0.931, 0.95, 0.969, 0.982, 0.994, 1,
  ]
  const radii = [
    1.19, 1.115, 1.066, 1.029, 1.013, 1.04, 1.071, 1.09, 1.061, 1.044, 1.003, 0.968, 0.923, 0.93, 0.947,
    0.968, 0.949, 0.918, 0.906, 0.882, 0.831, 0.758, 0.64, 0.478, 0.279, 0.024,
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
    // Smooth each joint locally. At the mid-shaft the phalanx stays
    // straight, including in the much tighter grip round a cup.
    const knots = [0, 0.483, 0.751, 1]
    const i = t < knots[1] ? 0 : t < knots[2] ? 1 : 2
    let z = (t - knots[i]) / (knots[i + 1] - knots[i])
    q.copy(line[i]).lerp(line[i + 1], z)
    for (let j = 1; j < 3; j++) {
      let e = Math.abs(t - knots[j])
      if (e >= 0.092) continue
      const w = 0.25 * 0.092 * (1 - e / 0.092) ** 2
      const a = w / (knots[j] - knots[j - 1]),
        b = w / (knots[j + 1] - knots[j])
      q.addScaledVector(line[j - 1], a)
        .addScaledVector(line[j], -a - b)
        .addScaledVector(line[j + 1], b)
    }
    return q
  }
  if (count === 10) {
    for (const i of [19, 16, 12, 6, 2]) {
      marks.splice(i, 1)
      radii.splice(i, 1)
    }
  }
  const hint = thumb ? new Vector3(s * 0.76, 0, 0.65) : new Vector3(s, 0, 0.103)
  for (let j = 0; j < marks.length; j++) {
    let t = marks[j]
    d.subVectors(along(a, t + 0.041), along(b, t - 0.041)).normalize()
    along(center, t)
    if (j === 0 || !u.lengthSq()) u.copy(hint)
    v.crossVectors(d, u).normalize()
    u.crossVectors(v, d).normalize()
    let R = r * radii[j]
    for (let k = 0; k < count; k++) {
      const phi = (k * tau) / count
      let top = Math.cos(phi),
        side = Math.sin(phi)
      const nail = top > 0.51 && t > 0.802 && t < 0.966
      let tone = 0.953 + 0.039 * Math.cos(phi - 0.55) + 0.032 * Math.cos((t - 0.495) * tau * 3)
      x.copy(center)
        .addScaledVector(u, R * top * (0.947 + (nail ? 0.027 : 0)))
        .addScaledVector(v, R * side)
      const i = B.vertex(x.x * 0.001, x.y * 0.001, x.z * 0.001, skin, thumb ? 1.298 : 1.262, tone)
      if (B.fingerUV) B.fingerUV.push(i, t, 0.5 + 0.5 * top)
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
    if (curl === 4) {
      // Loose grip on an open page. Long fingers on the far side of
      // the binding. Thumb behind it. Separate the pads along the edge.
      const touch = [
        [
          [9, 103, -33],
          [17, 121, -33],
          [33, 131, -33],
        ],
        [
          [9, 116, -13],
          [25, 137, -13],
          [44.61, 151, -14],
        ],
        [
          [10, 122, 8],
          [28, 144, 9],
          [47.51, 157, 7],
        ],
        [
          [10, 118, 29],
          [25, 139, 31],
          [45.25, 152, 32],
        ],
      ]
      knots.splice(1, 3, ...touch[i])
    } else if (curl === 3) {
      // Curl down the larger lacquered knob under the left palm
      // and the slightly narrower vacuum handle under the right.
      const knob = [
        [
          [13, 105, -34],
          [32, 117, -34],
          [47, 119, -32],
        ],
        [
          [12, 118, -13],
          [36, 134, -12],
          [59, 134, -13],
        ],
        [
          [15, 124, 9],
          [41, 138, 8],
          [67, 136, 7],
        ],
        [
          [12, 116, 31],
          [39, 128, 33],
          [61, 127, 32],
        ],
      ]
      for (let j = 0; j < 3; j++) {
        const [x, y, z] = knob[i][j]
        knots[j + 1] = [x, y - (s < 0 ? 3 : 0), z]
      }
    } else if (curl === 2) {
      const grip = [
        [
          [10, 101, -31],
          [26, 117, -30],
          [42, 111, -32],
        ],
        [
          [16, 119, -14],
          [35, 124, -24],
          [53, 114, -30],
        ],
        [
          [13, 124, 0],
          [35, 125, -7],
          [52, 101, -12],
        ],
        [
          [13, 116, 17],
          [37, 122, 12],
          [54, 103, 9],
        ],
      ]
      knots.splice(1, 3, ...grip[i])
    }
    finger(B, skin, knots, [8.37, 9.31, 10.19, 10.318][i], s)
  }
  finger(
    B,
    skin,
    curl === 4
      ? [
          [7, 29, 29],
          [33, 47, 41],
          [54, 74, 49],
          [45.42, 107, 42],
        ]
      : curl === 3
        ? [
            [7, 29, 29],
            [26, 44, 46],
            [49, 55, 56],
            [68, 73, 54],
          ]
        : curl === 2
          ? [
              [7, 29, 29],
              [28, 53, 48],
              [40, 77, 44],
              [48, 101, 32.1],
            ]
          : curl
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
export function manus(B, s, skin, closed = false) {
  B.shell(
    [
      ...(B.garments
        ? [
            [-0.008, 0.0213, 0.028, 0.0008, 0, 0.979],
            [-0.016, 0.0229, 0.032, 0.003, 0, 0.988],
          ]
        : [
            [0.022, 0.008, 0.01, 0, 0, 0.888],
            [0.014, 0.018, 0.022, 0, 0, 0.947],
            [-0.004, 0.024, 0.031, 0, 0, 0.947],
            [-0.009, 0.0248, 0.031, 0.002, 0, 0.911],
            [-0.014, 0.024, 0.032, 0.003, 0, 0.964],
          ]),
      [-0.033, 0.0235, 0.038, 0.005, -0.001 * s, 1.02],
      [-0.061, 0.021, 0.041, 0.003, 0, 1.012],
      [-0.079, 0.016, 0.042, 0.001, 0, 0.983],
      [-0.089, 0.013, 0.039, 0.002, 0, 0.947],
      [-0.1, 0.003, 0.022, 0.006, 0, 0.867],
    ],
    skin,
    1.22,
    B.garments ? 16 : 26,
    (x, y, z, a, j, co, si) => {
      const fade = Math.max(0, 1 - Math.abs(j - (B.garments ? 3 : 6)) * 0.319)
      const ridges = Math.cos((z - 0.011) * 311)
      return [x + 0.00129 * ridges * fade * s, y + 0.0032 * co * co * fade, z]
    },
  )
  B.ellipse(-s * 0.014, -0.042, 0.021, 0.015, 0.031, 0.02, skin, 1.22, 16, 8)
  const start = B.nodes.length
  B.fingerUV ??= []
  digits(B, skin, s, closed ? 3 : false)
  if (closed) B.pinch = { coords: B.fingerUV }
  else if (s < 0 || B.garments) {
    const curved = new B.constructor(2)
    curved.joint = B.joint
    curved.street = !!B.garments
    digits(curved, skin, s, true)
    const held = new B.constructor(2)
    held.joint = B.joint
    held.street = !!B.garments
    digits(held, skin, s, 2)
    B.pinch ??= { coords: B.fingerUV, grips: [] }
    B.pinch.grips.push({ start, curved, held })
  }
  if (!closed && B.garments) {
    const page = new B.constructor(2)
    page.joint = B.joint
    page.street = true
    digits(page, skin, s, 4)
    ;(B.bookHands ??= []).push({ start, page })
    B.pinch.pages = B.bookHands
  }
}
export function bindGrip(geo, pinch) {
  if (!pinch) return
  const { coords } = pinch
  const count = geo.attributes.position.count
  if (!geo.attributes.uv) geo.setAttribute('uv', new Float32BufferAttribute(new Float32Array(count * 2), 2))
  for (let j = 0; j < coords.length; j += 3)
    geo.attributes.uv.setXY(coords[j], coords[j + 1], coords[j + 2])
  // The cloth's second skinning position is free on hands. Store
  // the reading pose there. Pack its normal without a new attribute.
  if (geo.attributes.alternate && pinch.pages) {
    for (const { start, page } of pinch.pages) {
      const target = new BufferGeometry()
      target.setAttribute('position', new Float32BufferAttribute(page.pos, 3))
      target.setIndex(page.index)
      target.computeVertexNormals()
      const normal = target.attributes.normal.array
      const code = (x) => Math.max(0, Math.min(255, Math.round(127.5 * (x + 1))))
      for (let j = 0; j < page.pos.length; j += 3) {
        const n = code(normal[j]) + 256 * code(normal[j + 1]) + 65536 * code(normal[j + 2])
        geo.attributes.alternate.setXYZW(
          start + j / 3,
          page.pos[j],
          page.pos[j + 1],
          page.pos[j + 2],
          n / 16777216,
        )
      }
      target.dispose()
    }
  }
  if (!pinch.grips) return
  // Keep the two sets of grip poses in the existing facial motion
  // channels. Every such vertex belongs to a hand and never a face.
  const vertex = geo.attributes.position.array
  for (const { start, curved, held } of pinch.grips)
    for (const [pose, offset, shape] of [
      [curved, 'lidDelta', 'smileDelta'],
      [held, 'partDelta', 'browDelta'],
    ]) {
      for (const key of [offset, shape]) {
        if (!geo.attributes[key])
          geo.setAttribute(key, new Int8BufferAttribute(new Int8Array(count * 3), 3, true))
      }
      const target = new BufferGeometry()
      target.setAttribute('position', new Float32BufferAttribute(pose.pos, 3))
      target.setIndex(pose.index)
      target.computeVertexNormals()
      for (let j = 0; j < pose.pos.length; j++) {
        let i = start * 3 + j
        geo.attributes[offset].array[i] = Math.round(((pose.pos[j] - vertex[i]) * 127) / 0.113)
        geo.attributes[shape].array[i] = Math.round(target.attributes.normal.array[j] * 127)
      }
      target.dispose()
    }
}
