import * as T from 'three'
import { library } from './archive.js'

// Four occlusion samples per vertex in the moving rig. Avoid splitting
// the draw by hand, even when the right one is reaching for the lever.
let leather
function handLight(n, marine) {
  if (typeof palmShade === 'undefined' || !palmShade)
    return new T.BufferAttribute(new Uint8Array(n * 4).fill(255), 4, true)
  const bytes = (leather ??= library(palmShade))
  const info = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const road = info.getUint32(4, true),
    sea = info.getUint32(8, true)
  if (
    info.getUint32(0, true) !== 0x7412579 ||
    (marine ? sea : road) !== n ||
    bytes.length !== 12 + 4 * (road + sea)
  )
    throw Error('Steering posture data is out of date')
  const offset = 12 + (marine ? road * 4 : 0)
  return new T.BufferAttribute(bytes.subarray(offset, offset + n * 4), 4, true)
}
// Ring profiles are expressed in millimetres. The long radius tracks
// the width of the palm or digit, with a second radius for thickness.
const buff = 0xad6b40,
  cognac = 0x955633,
  saddle = 0x794127,
  tobacco = 0x693722,
  shadow = 0x37271d,
  steel = 0x9c9381,
  rib = 0x223237,
  coat = 0x30474d
const tau = Math.PI * 2

// For the reach, straighten the last three joints around the
// knuckle. Each tube ring inherits the bend of its centreline. Do
// this once, at mesh construction time. Both hands use local mm.
function openRings(profile, thumb) {
  const { atan2, hypot, sin, cos } = Math
  let u = profile[0][0],
    v = profile[0][2],
    r = 0
  return profile.map(([x, , z], i) => {
    if (i <= (thumb ? 2 : 4)) {
      u = x
      v = z
      return [u, v, 1, 0]
    }
    const dx = x - profile[i - 1][0],
      dz = z - profile[i - 1][2]
    const phase = (i - (thumb ? 2 : 4)) / (profile.length - (thumb ? 3 : 5))
    const a = atan2(-dx, -dz)
    const goal = thumb ? 1.172 - 0.344 * phase : 0.043 + 0.478 * phase * phase
    const len = hypot(dx, dz)
    u -= len * sin(goal)
    v -= len * cos(goal)
    r = goal - a
    return [u, v, cos(r), sin(r)]
  })
}
// Flatten only the underside of the glove as it closes. In the left
// palm the handle curves away from the finger bases. In the right
// palm it stays straight and flares out at the metal cap.
function squeeze(q, left) {
  const { atan2, hypot, cos, abs, sqrt, max } = Math
  const radial = left ? hypot(202 + q.x, q.y) - 202 : q.x
  const a = Math.PI - 0.542 - atan2(q.y, 202 + q.x)
  const r = left
    ? 16 + 1.17 * cos(14 * a) + 0.206 * cos(21 * a)
    : abs(q.y) > 56
      ? 22.1
      : abs(q.y) > 48
        ? 19.7
        : 18.6
  const d = hypot(radial, q.z)
  if (d > r + 0.014 || !d) return
  const k = (r - 0.234) / d
  q.x = left ? sqrt(max(1, (202 + k * radial) ** 2 - q.y * q.y)) - 202 : k * radial
  q.z *= k
}
export function drivingGear(marine = false) {
  const positions = [],
    uv = [],
    normal = [],
    kind = [],
    joint = [],
    indices = [],
    flex = [],
    colour = []
  const vector = (v) => new T.Vector3(...v)
  let side = 0
  function tube(bone, profile, perp, colourCode, material = 0, n = 16) {
    if (marine && side === 2 && material < 7) return
    const open = marine && bone === 0 && material === 2 ? openRings(profile, colourCode === buff) : null
    const axis = vector(perp)
    const length = profile.length
    let last = positions.length / 3
    for (let j = 0; j < length; j++) {
      const at = profile[j],
        p = vector(at)
      const before = profile[Math.max(0, j - 1)],
        after = profile[Math.min(length - 1, j + 1)]
      const tangent = vector(after).sub(vector(before))
      const step = Math.max(0.001, tangent.length())
      tangent.normalize()
      axis.addScaledVector(tangent, -axis.dot(tangent)).normalize()
      const edge = tangent.clone().cross(axis)
      const slopeA = (after[3] - before[3]) / step
      const slopeB = (after[4] - before[4]) / step
      for (let i = 0; i <= n; i++) {
        const a = (i * tau) / n,
          c = Math.cos(a),
          s = Math.sin(a)
        const shift = (at[5] || 0) * Math.sin((i === n ? 0 : a) * 4.216 + 0.693 * j)
        const radius = at[3],
          width = at[4]
        const q = p
          .clone()
          .addScaledVector(axis, c * (radius + shift))
          .addScaledVector(edge, s * (width + shift))
        const up = axis
          .clone()
          .multiplyScalar(c / radius)
          .addScaledVector(edge, s / width)
        up.addScaledVector(tangent, (-c * c * slopeA) / radius - (s * s * slopeB) / width).normalize()
        if (marine) {
          if (open) {
            const [x, z, c, s] = open[j]
            const u = q.x - at[0],
              v = q.z - at[2]
            const looseX = x + u * c + v * s,
              looseZ = z + v * c - u * s
            squeeze(q, !side)
            flex.push(
              (looseX - q.x) * 0.001,
              (looseZ - q.z) * 0.001,
              c * up.x + s * up.z - up.x,
              c * up.z - s * up.x - up.z,
            )
          } else {
            if (!bone && side !== 2) squeeze(q, !side)
            flex.push(0, 0, 0, 0)
          }
        }
        normal.push(up.x, up.y, up.z)
        positions.push(q.x * 0.001, q.y * 0.001, q.z * 0.001)
        joint.push(side * 6 + bone)
        uv.push(i / n, j / (length - 1))
        kind.push(material)
        const col = at[6] || colourCode
        colour.push((col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255)
        if (j > 0 && i < n) {
          const k = last + i
          indices.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1)
        }
      }
      if (j > 0) last += n + 1
    }
  }
  const Y = [0, 1, 0],
    X = [1, 0, 0]
  for (side = 0; side < 2; side++) {
    // The palm and wrist. The four finger bases nest in the wide end.
    tube(
      0,
      [
        [28, -32, 125, 27, 19],
        [28, -31, 112, 33, 22],
        [27, -27, 96, 35, 22],
        [24, -19, 83, 34, 21],
        [21, -13, 76, 37, 23],
        [17, -6, 62, 42, 25],
        [16, -2, 47, 45, 25],
        [18, 0, 35, 45, 22],
        [22, 2, 27, 44, 19],
        [28, 3, 19, 42, 14],
        [32, 3, 11, 39, 10],
        [34, 3, 6, 31, 7],
        [35, 3, 2, 22, 2.9],
      ],
      Y,
      cognac,
      1,
      26,
    )
    const fingers = [
      [35, 10.96, 1.011],
      [13.82, 11.45, 1.033],
      [-7.524, 10.858, 1.001],
      [-27.529, 9.953, 0.911],
    ]
    for (let i = 0; i < 4; i++) {
      const [y, r, f] = fingers[i]
      const rows = [
        [18, 39, 0.76],
        [25, 27, 1.079],
        [32, 17, 1.164],
        [35, 8, 1.101],
        [36, -1, 1.032],
        [35, -11, 1.041],
        [31, -20, 1.044],
        [25, -26, 1.071],
        [17, -31, 0.986],
        [8, -34, 0.947],
        [-3, -35, 0.901],
        [-12, -33, 0.937],
        [-19, -29, 0.852],
        [-23, -24, 0.791],
        [-25, -19, 0.641],
        [-25, -16, 0.131],
      ]
      tube(
        0,
        rows.map(([x, z, k], j) => {
          const u = j / (rows.length - 1)
          return [
            x * f - (2 * y * y) / 1600,
            y + 1.37 * Math.sin(u * 3.14) - y * 0.032 * u,
            z * f,
            k * r,
            k * r * 0.934,
            0.21,
            j > 8 ? saddle : i === 2 ? 0x9e5934 : cognac,
          ]
        }),
        Y,
        cognac,
        2,
      )
    }
    // Thumb lies over the front of the rim and closes above the spoke.
    tube(
      0,
      [
        [12, 0, 62, 21, 18],
        [5, 7, 54, 21.6, 17.9],
        [-4, 14, 48, 19.3, 15.3],
        [-11, 23, 42, 16.8, 14.1],
        [-16, 31, 35, 15.5, 14.2],
        [-19, 38, 28, 14.77, 13.9],
        [-22, 43, 22, 14.076, 13.94],
        [-24.13, 46, 14, 14.012, 13.155],
        [-24.13, 46, 8, 13.172, 12.251],
        [-25, 45, 3, 11.6, 11.24],
        [-25, 45, -1, 9.076, 8.29],
        [-25, 45, -4.21, 5.831, 5.269],
        [-25, 45, -5.67, 1.881, 1.69],
      ],
      Y,
      buff,
      2,
      19,
    )
    // Articulated leather cuff, a narrower strap and its keeper.
    const band = (from, to, r, h, col, kind) => {
      const at = (u, f) => [27, -27 - (u - 93) * 0.169, u, r * f, h * f]
      tube(0, [at(from, 0.934), at(from + 0.81, 1), at(to - 0.81, 1), at(to, 0.938)], Y, col, kind, 24)
    }
    band(84, 124, 38, 29.46, tobacco, 1)
    band(94, 113, 39.41, 30.122, cognac, 3)
    band(85, 88, 38.489, 29.998, saddle, 0)
    band(116, 120, 38.811, 30.161, shadow, 0)
    // The tab and punched metal snap are aligned to the palm.
    tube(
      0,
      [
        [-3.1, -25.4, 104, 6.49, 6.49],
        [-4.35, -25.4, 104, 6.31, 6.31],
        [-5.96, -25.4, 104, 5.21, 5.21],
        [-6.98, -25.4, 104, 0.33, 0.33],
      ],
      Y,
      steel,
      6,
      20,
    )
    // Folds bunch toward the elbow. The sleeves overlap the leather.
    tube(
      2,
      [
        [0, 0.7, 0, 59, 59],
        [0, -24, 0, 65, 60, 3.8],
        [0, -57, 0, 67, 61, 4.1],
        [0, -79, 0, 57, 58, 2.7],
        [0, -88, 0, 64, 63, 4.714],
        [0, -117, 0, 66, 62, 6.3],
        [0, -137, 0, 59, 57, 3.1],
        [0, -153, 0, 63, 59, 4.71],
        [0, -189, 0, 58, 54, 4.3],
        [0, -197, 0, 51, 48, 2.74],
        [0, -209, 0, 58, 53, 3.31],
        [0, -225, 0, 58, 53, 4.24],
        [0, -243, 0, 46, 43, 1.94],
        [0, -251, 0, 43, 39],
      ],
      X,
      coat,
      4,
      24,
    )
    tube(
      2,
      [
        [0, -237, 0, 47.3, 42.8],
        [0, -242, 0, 49, 44.9],
        [0, -246, 0, 49, 44.9],
        [0, -249, 0, 47.224, 42.7],
        [0, -277, 0, 44, 41],
        [0, -304, 0, 43, 40],
        [0, -308, 0, 41, 38],
        [0, -311, 0, 34, 33],
        [0, -311, 0, 1, 1],
      ],
      X,
      rib,
      5,
      28,
    )
    tube(
      1,
      [
        // Close the upper sleeve over the deltoid. The arm can swing
        // forward of the torso at full lock or when boarding.
        [0, 66, 0, 0.12, 0.12],
        [0, 65, 0, 16, 15],
        [0, 60, 0, 32, 30, 0.45],
        [0, 49, 0, 49, 44, 0.8],
        [0, 33, 0, 63, 55, 1],
        [0, 12, 0, 71, 63, 1.14],
        [0, -2, 0, 74, 67, 1.31],
        [0, -10, 0, 74, 67, 1.49],
        [0, -13, 0, 72, 65, 1.58],
        [0, -15, 0, 74, 67, 1.82],
        [0, -42, 0, 79, 73, 2],
        [0, -94, 0, 81, 72, 2.83],
        [0, -166, 0, 77, 67, 3.61],
        [0, -243, 0, 64, 66, 6.406],
        [0, -269, 0, 62, 62],
        [0, -317, 0, 67, 65, 3.7],
        [0, -353, 0, 51, 47],
        [0, -369, 0, 1, 1],
      ],
      X,
      coat,
      4,
      21,
    )
    // Seated thigh and shin, with extra fullness across the kneecap.
    const indigo = 0x435161,
      stone = 0x4e5e6a
    tube(
      3,
      [
        [0, 0, 0, 94, 89],
        [0, -58, 0, 95, 91, 1.7],
        [0, -148, 0, 89, 89, 2.2],
        [0, -228, 0, 82, 85, 1.9],
        [0, -296, 1, 73, 78, 3.141],
        [0, -320, 1, 68, 74, 3.85],
        [0, -332, 1, 69, 72, 4.113],
        [0, -349, 1, 74, 74, 3.746],
        [0, -371, 3, 68, 71, 2.8],
        [0, -399, 1, 63, 71, 1.231],
        [0, -422, 1, 61, 67, 1.137],
        [0, -452, 0, 54, 56, 0.98],
        [0, -471, 0, 39, 39, 0.977],
        [0, -481, 0, 17, 18, 0.86],
        [0, -483, 0, 1, 1],
      ],
      X,
      indigo,
      7,
      26,
    )
    tube(
      4,
      [
        [0, 23, 0, 52, 58],
        [0, 0, 0, 61, 62, 1.968],
        [0, -36, 0, 65, 67, 3.083],
        [0, -62, 0, 68, 62, 5.163],
        [0, -86, 0, 56, 56, 3.616],
        [0, -115, 0, 59, 63, 1.351],
        [0, -188, 0, 58, 63, 1.969],
        [0, -261, 0, 52, 55, 1.794],
        [0, -309, 0, 49, 53, 4.1],
        [0, -317, 0, 46, 46, 2.1],
        [0, -337, 0, 52, 51, 3.83],
        [0, -345, 0, 45, 46, 2.467],
        [0, -358, 0, 46, 48, 2.21],
        [0, -363, 0, 48, 49, 1.74, stone],
        [0, -370, 0, 48, 48, 1.549, stone],
        [0, -378, 0, 37, 38, 0.71],
        [0, -378, 0, 1, 1],
      ],
      X,
      indigo,
      7,
      24,
    )
    // The contact patch of each sole sits at Y=0 in the heel frame.
    const bottom = [
      [0, 5, 29],
      [0, 18, 37],
      [0, 42, 43],
      [0, 86, 43],
      [1, 132, 45],
      [3, 176, 52],
      [3, 206, 53],
      [3, 244, 47],
      [4, 265, 31],
      [6, 276, 3],
    ]
    tube(
      5,
      bottom.map(([y, z, w]) => [0, y + 12, -z, w, 12]),
      X,
      0x312827,
      5,
      24,
    )
    tube(
      5,
      [
        [0, 57, -12, 27, 36],
        [0, 64, -31, 38, 51],
        [0, 68, -63, 41, 56],
        [0, 64, -88, 41, 48],
        [0, 58, -124, 43, 39],
        [0, 49, -159, 47, 31],
        [0, 46, -196, 51, 28],
        [0, 47, -228, 49, 27],
        [0, 47, -258, 33, 21],
        [0, 44, -271, 5, 8],
      ],
      X,
      tobacco,
      1,
      22,
    )
    for (let j = 0; j < 5; j++) {
      const f = (x) => [x, 109 - j * 7 - 0.012 * x * x, -104 - j * 15, 2.4, 2.7]
      tube(5, [f(-27), f(-12), f(0), f(13), f(27)], Y, shadow, 0, 8)
    }
  }
  // Jacket, waistband and two woven sections of a three-point belt.
  const lap = 0x1d2227,
    black = 0x131b20
  tube(
    0,
    [
      [0, -760, 121, 186, 126],
      [0, -702, 118, 225, 153, 0.4],
      [0, -684, 91, 221, 162],
      [0, -653, 79, 213, 169],
      [0, -585, 85, 191, 131],
    ],
    X,
    0x344353,
    7,
    36,
  )
  tube(
    0,
    [
      [0, -664, 68, 177, 151],
      [0, -653, 72, 192, 152],
      [0, -633, 77, 201, 151],
      [0, -602, 85, 191, 157],
      [0, -594, 96, 187, 153],
    ],
    X,
    rib,
    5,
    32,
  )
  tube(
    0,
    [
      [0, -628, 80, 186, 147],
      [0, -595, 79, 202, 166, 7],
      [0, -563, 71, 208, 167, 6.1],
      [0, -518, 78, 191, 147, 5],
      [0, -489, 79, 173, 149, 8],
      [0, -466, 72, 185, 147, 9],
      [0, -392, 89, 193, 148, 5],
      [0, -295, 99, 211, 148, 4.1],
      [0, -232, 113, 235, 142, 3.6],
      [0, -197, 116, 243, 131, 2.4],
      [0, -172, 126, 234, 118, 3],
      [0, -155, 121, 205, 101],
      [0, -141, 98, 118, 93],
      [0, -133, 99, 69, 71],
      [0, -131, 102, 3, 5],
    ],
    X,
    coat,
    8,
    42,
  )
  tube(
    0,
    [
      [-244, -631, 34, 25, 4],
      [-237, -621, -31, 25, 4],
      [-187, -615, -85, 25, 4],
      [-114, -614, -113, 25, 4],
      [-16, -616, -119, 25, 4],
      [99, -614, -117, 25, 4],
      [173, -618, -101, 25, 4],
      [223, -626, -68, 25, 4],
      [249, -649, -27, 25, 4],
    ],
    Y,
    lap,
    5,
    16,
  )
  tube(
    0,
    [
      [-455, 11, 326, 24, 1.53],
      [-427, 1, 294, 24, 1.53],
      [-305, -91, 131, 24, 1.57],
      [-253, -120, 69, 24, 1.67],
      [-224, -137, 33, 24, 1.61],
      [-205, -153, 7, 24, 1.6],
      [-177, -169, -5, 24, 1.53],
      [-137, -209, -13, 24, 1.54],
      [-72, -267, -51, 24, 1.54],
      [3, -342, -67, 24, 1.54],
      [74, -419, -81, 24, 1.54],
      [143, -504, -73, 24, 1.54],
      [192, -563, -72, 24, 1.54],
      [239, -629, -49, 24, 1.54],
      [245, -653, 3, 24, 1.54],
    ],
    [1, 0.91, 0],
    lap,
    5,
    18,
  )
  tube(
    0,
    [
      [245, -689, 69, 32, 23],
      [245, -653, -11, 32, 19],
      [243, -643, -33, 32, 19],
      [242, -635, -51, 29, 17, 0, black],
      [242, -627, -63, 25, 14, 0, 0x9d352e],
    ],
    Y,
    black,
    0,
    16,
  )
  const g = new T.BufferGeometry()
  for (let [name, data, size] of [
    ['position', positions, 3],
    ['uv', uv, 2],
    ['normal', normal, 3],
    ['kind', kind, 1],
    ['joint', joint, 1],
    ['colour', colour, 3],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(data, size))
  }
  if (marine) g.setAttribute('flex', new T.Float32BufferAttribute(flex, 4))
  g.setAttribute('leatherLight', handLight(g.attributes.position.count, marine))
  g.setIndex(indices)
  return g
}
