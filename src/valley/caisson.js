// The outer face stays inside the same 164 x 409 m collision box. The
// back of the glass is inset behind the jambs by several decimetres.
// Structural dimensions are also used by the per-room light model.
export const shellX = 81.396
export const shellZ = 203.886
export const storey = 4.465
export const serviceBays = 65
export const pumpBays = 26

const graphite = 0x3f4c53,
  zinc = 0x879093,
  blue = 0x293c44,
  iron = 14
const amber = 0xc26631,
  pearl = 0xdcd9c8,
  glaze = 19,
  footing = 20

export function curtainWall(B) {
  B.pin(1)
  // Continuous folded extrusions. The recessed web has no back face,
  // and the front returns taper into the gasket instead of overlapping.
  for (const long of [false, true]) {
    const half = long ? shellZ : shellX
    const distance = long ? shellX : shellZ
    const n = long ? serviceBays : pumpBays
    const scale = (2 * half) / n
    for (const sign of [-1, 1]) {
      const at = (u, v, w) =>
        long ? [sign * (distance + w), v, -u * sign] : [u * sign, v, sign * (distance + w)]
      const width = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
      function post(u, y0, y1, profile, tone, id) {
        for (let k = 1; k < profile.length; k++) {
          const a = profile[k - 1],
            b = profile[k]
          B.quad(
            at(u + a[0], y0, a[1]),
            at(u + b[0], y0, b[1]),
            at(u + b[0], y1, b[1]),
            at(u + a[0], y1, a[1]),
            a[2] ?? tone,
            id,
            width(a, b),
            y1 - y0,
            a[3] ?? 1,
          )
        }
      }
      function shelf(y, profile, tone, id = glaze) {
        for (let k = 1; k < profile.length; k++) {
          const a = profile[k - 1],
            b = profile[k]
          B.quad(
            at(-half, y + a[0], a[1]),
            at(half, y + a[0], a[1]),
            at(half, y + b[0], b[1]),
            at(-half, y + b[0], b[1]),
            a[2] ?? tone,
            id,
            half * 2,
            width(a, b),
            a[3] ?? 1,
          )
        }
      }
      const ordinary = [
        [-0.113, -0.011, blue],
        [-0.102, 0.214],
        [-0.071, 0.246],
        [0.071, 0.246],
        [0.098, 0.222],
        [0.113, -0.011],
      ]
      const main = [
        [-0.249, -0.013, blue],
        [-0.236, 0.292],
        [-0.175, 0.371],
        [0.172, 0.371],
        [0.233, 0.283, blue],
        [0.249, -0.013],
      ]
      const foundation = [
        [-0.712, -0.017],
        [-0.544, 0.346],
        [0.544, 0.346],
        [0.712, -0.017],
      ]
      const recess = [
        [-0.063, -0.012, blue],
        [-0.078, 0.147],
        [-0.023, 0.196],
        [0.021, 0.196],
        [0.064, -0.013],
      ]
      // Both elevations close at the applied corner trims.
      for (let i = 1; i < n; i++) {
        const u = -half + scale * i
        const primary = i % 5 === 3
        post(u, 2.304, 56.336, primary ? main : ordinary, primary ? graphite : zinc, glaze)
        if (!primary) continue
        post(u, -66.739, 2.312, foundation, 0xa39f91, footing)
        // A smaller pipe sits in front of each fifth upright. Individual
        // cleats meet the service bands on the floor centres.
        const [x, , z] = at(u, 2.394, 0.442)
        const reserved = long
          ? Math.abs(-sign * u - 14) < 18.8
          : Math.abs(u) < 23.66 || Math.abs(Math.abs(u) - 60.126) < 14.18
        if (reserved) continue
        const [xx, , zz] = at(u, 0, 0.432)
        const bottom = long && Math.abs(u - Math.round(u / 109.024) * 109.024) < 9.6 ? 20.191 : 2.394
        B.tube(x, bottom, z, 0.065, 56.284 - bottom, i % 2 ? amber : pearl, iron, 8)
        for (let v = 1; v <= 11; v += 2) {
          const h = storey * v + 0.174
          if (h < bottom) continue
          B.box(xx, h, zz, long ? 0.211 : 0.278, 0.156, long ? 0.278 : 0.211, graphite, iron)
        }
      }
      for (let j = 0; j < 13; j++) {
        shelf(storey * j + 2.621, recess, j % 4 === 0 ? pearl : zinc)
        if (j < 12)
          shelf(
            storey * (j + 1) - 0.113,
            [
              [-0.076, -0.021, 0x172938],
              [-0.084, 0.14],
              [0.051, 0.137],
              [0.068, -0.02],
            ],
            graphite,
          )
      }
      shelf(
        2.298,
        [
          [-0.26, -0.012, blue],
          [-0.211, 0.362],
          [0.064, 0.368],
          [0.121, 0.011],
        ],
        graphite,
      )
      // Protect the corners below the tide mark as well as on dry sites.
      for (const s of [-1, 1]) {
        const u = s * (half - 0.38)
        post(
          u,
          -68,
          57.002,
          [
            [-0.364, -0.047],
            [-0.364, 0.312],
            [-0.289, 0.401],
            [0.282, 0.401],
            [0.364, 0.312],
            [0.364, -0.047],
          ],
          graphite,
          glaze,
        )
      }
    }
  }
}

// Deep folded steel and an outer cage protect two axial extraction fans.
// No stair, door or other implied access on the exposed tidal foundations.
export function louvre(B, k, z) {
  const cap = (offset, y, w, h, tone, depth = 0.154) =>
    B.box(k * 81.909, y, z + offset, depth, h, w, tone, iron)
  for (const sign of [-1, 1]) {
    cap(0, 8.19 + sign * 3.63, 14.247, 0.242, graphite)
    cap(sign * 7.025, 8.19, 0.247, 7.242, zinc)
    cap(0, 8.19 + sign * 3.816, 14.284, 0.087, blue)
    cap(sign * 3.488, 8.19 + 3.437, 6.728, 0.043, pearl, 0.174)
    for (const v of [-1, 1]) {
      cap(sign * 7.042, 8.19 + v * 3.65, 0.33, 0.254, zinc, 0.167)
      cap(sign * 3.521, 8.19 + v * 3.67, 0.15, 0.274, amber, 0.17)
    }
  }
  cap(0, 8.19, 0.245, 7.091, zinc)
}
