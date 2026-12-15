// Scale in metres. The raised seam around the base locates itself on
// the 76 mm flat of the saucer, while the glaze stops short of the foot.
import { M, PI, tau, jewel } from '../iron.js'
import { patch, turned, pipe, pathOf, bevel, pivot } from '../../craft.js'
const { sin, cos, abs, sign, pow } = Math
const ivory = 0xffefcc,
  gilt = 0xecbe66,
  fired = 150,
  liquid = 151,
  crumb = 152,
  gel = 153,
  icing = 154
const almond = 0xffdc94,
  crust = 109,
  rind = 108
export function beaker(B) {
  const profile = [
    [0, 0.0046],
    [0.021, 0.0046],
    [0.024, 0.0034],
    [0.025, 0.0002],
    [0.03, 0.0002],
    [0.031, 0.001],
    [0.031, 0.004],
    [0.034, 0.005],
    [0.038, 0.0064],
    [0.042, 0.0092],
    [0.044, 0.012],
    [0.045, 0.017],
    [0.045, 0.019],
    [0.045, 0.021],
    [0.0451, 0.078],
    [0.0452, 0.081],
    [0.0454, 0.082],
    [0.0454, 0.0835],
    [0.0455, 0.086],
    [0.0456, 0.088],
    [0.0455, 0.0896],
    [0.0449, 0.0906],
    [0.044, 0.091],
    [0.0428, 0.091],
    [0.0415, 0.0905],
    [0.0408, 0.0896],
    [0.0403, 0.088],
    [0.0403, 0.085],
    [0.0403, 0.081],
    [0.0403, 0.08],
    [0.0403, 0.077],
    [0.0403, 0.023],
    [0.0401, 0.02],
    [0.039, 0.016],
    [0.037, 0.014],
    [0.034, 0.012],
    [0.031, 0.011],
    [0, 0.011],
  ]
  const gold = (j) => [12, 16, 21, 22, 28].includes(j)
  turned(
    B,
    0,
    0,
    0,
    profile,
    (i, j) => (gold(j) ? gilt : j < 6 ? 0xc49868 : j >= 24 ? ivory : 0xffffff),
    (i, j) => (gold(j) ? M.brass : j < 6 ? crumb : j >= 24 ? M.ceramic : fired),
    64,
  )
  const handleBase = B.i.length * 2
  // Raised thumb rest and a flatter inside face to the handle.
  pipe(
    B,
    pathOf(35, (t) => {
      const u = sin(PI * t),
        bow = cos(PI * t)
      return [-0.045 - 0.034 * pow(u, 0.903), 0.048 + 0.0284 * bow + 0.0056 * u * bow, 0]
    }),
    0.00625,
    0xffffff,
    fired,
    12,
  )
  for (const y of [0.02, 0.076]) {
    jewel(B, -0.0497, y, 0, 0.0078, 0.0087, 0xffffff, fired, 16, 7)
  }
  pipe(
    B,
    pathOf(24, (t) => {
      let u = t * PI
      return [-0.045 - 0.0371 * sin(u), 0.048 + 0.0284 * cos(u) + 0.0056 * sin(u) * cos(u), -0.0055]
    }),
    0.00065,
    gilt,
    M.brass,
    6,
  )
  for (let j = handleBase; j < B.i.length * 2; j += 3) B.p[j] = Math.min(B.p[j], -0.042)
  // XZ coordinates are the stable UVs for the moving liquid plane. Bury
  // its outside edge in the clay. The wall always occludes the far edge.
  patch(
    B,
    64,
    1,
    (u, v) => {
      const x = sin(tau * u) * v,
        z = cos(tau * u) * v
      return [[0.04073 * x, 0, 0.04073 * z], [0, 1, 0], x, z]
    },
    0xffffff,
    liquid,
  )
}
const roll = (i, j) => 0.5 + 0.5 * sin(157.157 * i + 59.453 * j + 831.318 * cos(0.896 * i - j))
function toast(B, k) {
  const dark = k === 11
  // A cut through a domed boule. The crust turns square at the base.
  const curve = (u, r) => {
    const t = u * tau,
      a = sin(t),
      b = cos(t)
    const shoulder = 1 + 0.018 * cos(5 * t) + 0.017 * sin(9 * t)
    return [
      0.043 * r * sign(a) * pow(abs(a), 0.842) * shoulder,
      0.032 * r * (b < 0 ? -pow(-b, 0.653) : b) * shoulder,
    ]
  }
  const profile = [
    [0, 0.001],
    [0.86, 0.001],
    [0.94, 0.0018],
    [1, 0.003],
    [1.018, 0.008],
    [1, 0.013],
    [0.96, 0.015],
    [0.914, 0.0156],
    [0.892, 0.0158],
    [0, 0.016],
  ]
  patch(
    B,
    46,
    profile.length - 1,
    (u, v, i, j) => {
      const [r, y] = profile[j]
      const [x, z] = curve(u, r)
      return [
        [x, y + 0.00072 * r * sin(21.2 * u), z],
        j === 9
          ? [0, 1, 0]
          : [sin(u * tau), j === 0 ? -1 : j < 4 ? -0.88 : j === 4 ? 0.1 : j < 6 ? 1 : 4, cos(u * tau)],
        x,
        z,
      ]
    },
    (i, j) =>
      j === 8 || j < 1 ? (dark ? 0xab6730 : 0xffcf83) : dark ? 0x692609 : j === 4 ? 0x983e13 : 0xc66925,
    (i, j) => (j === 8 || j < 1 ? crumb : crust),
  )
  if (k === 8) {
    // Spoon tracks in the conserve. Glazed pieces of fig, seeds and zest.
    patch(
      B,
      42,
      8,
      (u, v) => {
        const [x, z] = curve(u, v * (0.73 + 0.09 * sin(u * 39.5) + 0.05 * cos(61 * u)))
        const h = 0.0208 - 0.0038 * pow(v, 4) + 0.0011 * cos(v * 31.7 + u * tau)
        return [[x, h, z], [0.34 * sin(u * tau), 1, 0.34 * cos(u * tau)], x, z]
      },
      0xa12216,
      gel,
    )
    for (let j = 0; j < 24; j++) {
      let [x, z] = curve(roll(2, j), 0.587 * roll(17, j))
      jewel(B, x, 0.0206, z, 0.0017 + 0.0024 * roll(13, j), 0.0028, j % 3 ? 0xb62719 : 0x730c16, gel, 7, 4)
      jewel(B, x, 0.0235, z, 0.00066, 0.00029, almond, icing, 5, 3)
    }
    for (let i = 0; i < 5; i++) {
      const x = 0.023 * sin(i * 6.719),
        z = 0.011 * cos(i * 2.33)
      pipe(
        B,
        pathOf(10, (f) => [x - 0.013 * f, 0.0217 + 0.0043 * sin(f * PI), z + 0.004 * cos(f * 5)]),
        0.00061,
        0xfd8825,
        rind,
        6,
      )
    }
  } else if (dark) {
    for (let i = 0; i < 66; i++) {
      const [x, z] = curve(roll(i, 3), 0.206 + 0.712 * roll(i, 8))
      const t = i * 2.4
      pipe(
        B,
        pathOf(6, (f) => [x + 0.0041 * f * sin(t), 0.0166 + 0.0008 * sin(PI * f), z + 0.0034 * f * cos(t)]),
        0.00083,
        i % 3 ? 0x693419 : 0xe9ba74,
        crust,
        5,
      )
    }
  } else {
    for (let j = -2; j <= 2; j++) {
      const a = 0.0081 * j
      pipe(
        B,
        pathOf(20, (t) => [a + 0.018 * t - 0.0086, 0.01607, (t - 0.5) * 0.042 + 0.0023 * cos(5.824 * t)]),
        0.00039,
        0x8c3710,
        crust,
        5,
      )
    }
    pivot(B, -0.004, 0.0168, 0.002, -0.539, () => {
      bevel(B, 0, 0.0027, 0, 0.027, 0.0061, 0.021, 0.0024, 0xffd766, icing, { plump: 0.0008 })
      for (let i = 0; i < 7; i++)
        B.beam(
          [-0.011, 0.0055, 0.008 - 0.0024 * i],
          [0.01, 0.0057, 0.008 - 0.0024 * i],
          0.00069,
          0xffec97,
          icing,
        )
    })
  }
}
function cake(B) {
  // Layer cake, cut through the centres of the cherries. Cream at the
  // edge gives way to a rosette and a single stalk by the outer crust.
  for (let [low, high, c, m] of [
    [0, 0.013, 0xf7ad51, crumb],
    [0.013, 0.016, ivory, icing],
    [0.016, 0.02, 0xb21a25, gel],
    [0.02, 0.023, ivory, icing],
    [0.023, 0.036, 0xffc562, crumb],
    [0.036, 0.04, ivory, icing],
  ]) {
    patch(
      B,
      16,
      1,
      (u, v) => {
        const t = 0.581 * (u - 0.5)
        return [
          [0.079 * cos(t) - 0.033, low + v * (high - low), 0.079 * sin(t)],
          [1, 0, sin(t)],
          u * 0.049,
          low + v * (high - low),
        ]
      },
      ivory,
      icing,
    )
    for (let s of [-1, 1]) {
      const y = s < 0 ? low : high
      B.quad([-0.033, y, 0], [0.0427, y, -0.02265], [0.046, y, 0], [0.0427, y, 0.02265], c, m, 0.079, 0.045)
      B.quad(
        [-0.033, low, 0],
        [0.0427, low, s * 0.02265],
        [0.0427, high, s * 0.02265],
        [-0.033, high, 0],
        c,
        m,
        0.078,
        high - low,
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    let z = 0.0039 + 0.00286 * i
    for (let s of [-1, 1]) jewel(B, -0.033 + z * 3.301, 0.0187, z * s, 0.0031, 0.0037, 0x971421, gel, 7, 4)
  }
  pipe(
    B,
    pathOf(61, (u) => {
      let t = u * 13.362,
        r = 0.012 * (1 - 0.798 * u)
      return [0.028 + sin(t) * r, 0.041 + 0.0118 * u, cos(t) * r]
    }),
    0.0039,
    0xfff7dd,
    icing,
    8,
  )
  jewel(B, 0.026, 0.055, -0.001, 0.0095, 0.0088, 0xd11413, gel, 17, 8)
  pipe(
    B,
    pathOf(15, (t) => [0.026 + 0.0138 * t * t, 0.0634 + t * 0.0167, -0.001 - 0.0071 * t]),
    0.00067,
    0x605320,
    crust,
    6,
  )
}
function tart(B) {
  const pie = [
    [0, 0],
    [0.029, 0.0004],
    [0.033, 0.002],
    [0.042, 0.015],
    [0.043, 0.018],
    [0.04, 0.021],
    [0.036, 0.02],
    [0.034, 0.015],
    [0.032, 0.014],
    [0, 0.014],
  ]
  patch(
    B,
    80,
    pie.length - 1,
    (u, v, i, j) => {
      const [r, y] = pie[j],
        t = tau * u
      const l = r * (1 + 0.032 * cos(t * 20))
      return [
        [sin(t) * l, y, cos(t) * l],
        [sin(t), j < 2 ? -4 : j < 5 ? 0.19 : j > 7 ? 5 : 1.3, cos(t)],
        u * 0.246,
        v * 0.028,
      ]
    },
    (i, j) => (j >= 7 ? ivory : j === 4 || j === 5 ? 0xa94613 : 0xf49c43),
    (i, j) => (j >= 7 ? icing : crust),
  )
  jewel(B, 0, 0.0149, 0, 0.0359, 0.0092, ivory, icing, 23, 6)
  for (let i = 0; i < 11; i++) {
    const t = (tau * i) / 11,
      x = sin(t) * 0.0261,
      z = cos(t) * 0.0261
    if (i % 2 === 1) {
      jewel(B, x, 0.0248, z, 0.00774, 0.00731, 0x354370, gel, 11, 6)
      jewel(B, x, 0.0321, z, 0.00221, 0.00083, 0x292235, crumb, 6, 3)
    } else {
      // Raspberries with individual drupelets.
      for (let j = 0; j < 3; j++)
        for (let k = 0; k < 7 - j; k++) {
          const a = (tau * (k + 0.5 * j)) / (7 - j),
            r = 0.00586 - 0.00148 * j
          jewel(
            B,
            x + sin(a) * r,
            0.0226 + 0.0043 * j,
            z + cos(a) * r,
            0.003,
            0.00334,
            j === 1 ? 0xd32338 : 0xb2162f,
            rind,
            6,
            3,
          )
        }
    }
  }
  for (let i = 0; i < 4; i++) {
    const t = i * PI * 0.5 + 0.317
    jewel(B, 0.0087 * sin(t), 0.028, 0.0087 * cos(t), 0.00819, 0.0094, 0xe83525, gel, 11, 6)
  }
  for (let j = 0; j < 3; j++)
    pivot(B, 0, 0.037, 0, j * 2.166, () => {
      for (let s of [-1, 1])
        B.quad(
          [0, 0, 0],
          [0.01, 0.0049, s * 0.008],
          [0.024, 0.0063, 0],
          [0.009, 0.0034, 0],
          s < 0 ? 0x67a838 : 0x578722,
          rind,
          0.024,
          0.009,
        )
      B.beam([0, 0.0005, 0], [0.023, 0.0067, 0], 0.00074, 0x96ae42, rind)
    })
}
export function extra(B, k) {
  if (k === 9) tart(B)
  else if (k === 10) cake(B)
  else toast(B, k)
}
