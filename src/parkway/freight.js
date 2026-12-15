import { saloon } from './saloon.js'
// Four commercial bodies sharing the same running gear, reflective
// trim, hot lenses and working registrations as the private cars.
import {
  start,
  finish,
  runningGear,
  mould,
  wrapPanel,
  lamps,
  sideRect,
  endRect,
  outsideMirrors,
  driver,
  sideLights,
  wipers,
  sides,
  tyre,
  obsidian,
  aluminium,
  ivory,
  white,
  paint,
  pane,
  stop,
  steel,
  turn,
  alum,
  satin,
  bulb,
  foil,
  label,
} from './bodyshop.js'
import { mix } from '../land.js'

const { cos, sin, PI, max } = Math,
  tau = 2 * PI
function cab(p, rear) {
  const { B, G, type, width: w, len: f, profile: n, mid, high } = p
  const van = type === 11
  const width = w - (van ? 0.035 : 0.082)
  const belt = van ? 1.389 : 1.861
  const roof = van ? 2.434 : 2.861
  const nose = f - 0.059
  const top = van ? f - 0.935 : f - 0.282
  const tilt = van ? 0.282 : 0.081
  mould(p, 0.855, belt - 0.816, width, nose, rear, 0.214, white, paint, 0.055)
  const panels = [
    [belt, width, nose, rear, 0.206],
    [belt + 0.063, width - 0.009, nose - tilt * 0.119, rear, 0.213],
    [roof - 0.081, width - 0.046, top + 0.024, rear, 0.205],
    [roof, width - 0.084, top, rear, 0.218],
  ]
  if (mid) mould(p, belt - 0.043, 0.076, width + 0.009, nose + 0.004, rear, 0.207, 0x212527)
  wrapPanel(G || B, panels, n, 0x75888e, pane, false)
  const ridgeline = van ? 2.856 : 3.093
  wrapPanel(
    B,
    [
      [roof - 0.031, width - 0.038, top + 0.093, rear, 0.187],
      [roof + 0.103, width - 0.034, top + 0.067, rear, 0.166],
      [ridgeline - 0.064, width - 0.061, van ? top - 0.201 : top - 0.051, rear, 0.196],
      [ridgeline, width - 0.141, van ? top - 0.394 : top - 0.251, rear + 0.035, 0.158],
    ],
    n,
    white,
    paint,
  )
  if (!mid) {
    endRect(B, 0, 1.321, nose + 0.012, 1.436, 0.514, obsidian)
    return
  }
  B.bar(0, belt - 0.084, nose - 0.398, 1.79, 0.17, 0.71, 0x1c2427)
  B.bar(0, 0.944, nose - 0.061, 1.16, 0.227, 0.141, 0x181c1d)
  B.bar(0, 0.828, nose - 0.011, 1.33, 0.038, 0.071, 0x767d7f, alum)
  B.bar(0, belt - 0.304, nose - 0.014, 1.51, van ? 0.251 : 0.46, 0.081, 0x181b1e)
  const grille = van ? 4 : 8
  for (let i = 0; i < grille; i++) {
    const y = belt - 0.21 + 0.059 * (i - (grille - 1) * 0.5)
    B.bar(
      0,
      y - 0.09,
      nose + 0.029,
      max(0.719, 1.343 - i * 0.041),
      0.019,
      0.018,
      i % 3 === 0 ? aluminium : 0x555859,
      i % 3 === 0 ? steel : alum,
    )
  }
  B.oval(0, belt - 0.297, nose + 0.041, 0.094, 0.085, 0.021, 0xd3d2c5, steel, 11, 5)
  B.rod([0.071, belt - 0.217, nose + 0.069], [-0.057, belt - 0.325, nose + 0.068], 0.019, 0x323a45, 0, 6)
  for (let s of sides) {
    const x = s * width
    B.rod([x, belt, nose - 0.141], [(width - 0.064) * s, roof, top - 0.093], 0.067, white, paint, 0 + n + 3)
    B.rod([x, belt, rear + 0.127], [(width - 0.063) * s, roof, rear + 0.141], 0.1, white, paint, 7)
    B.rod([x, belt, nose - 0.487], [(width - 0.064) * s, roof, top - 0.188], 0.027, tyre, 0, 6)
    B.bar(x, belt - 0.283, rear + 0.139, 0.014, 0.508, 0.015, 0x2a2c2b)
    B.bar(x, belt - 0.151, rear + 0.328, 0.054, 0.056, 0.228, tyre)
    if (!van) {
      B.bar((w - 0.078) * s, 0.48, rear + 0.403, 0.251, 0.121, 0.506, 0x4e5658, alum)
      B.bar((w - 0.059) * s, 0.661, rear + 0.418, 0.263, 0.071, 0.489, 0x909795, alum)
      if (high)
        for (let j = 0; j < 4; j++) B.bar(w * s, 0.704, rear + 0.284 + j * 0.083, 0.152, 0.017, 0.035, tyre)
    }
    B.rod(
      [s * 0.704, roof + 0.068, top + 0.074],
      [s * 0.704, roof + 0.11, top + 0.102],
      0.061,
      0xda8b29,
      turn,
      7,
    )
    if (high) {
      sideRect(B, s * (width + 0.008), belt - 0.397, rear + 0.586, 0.59, 0.31, white, label + 6)
      B.bar(x, belt - 0.052, (rear + nose) * 0.5, 0.04, 0.029, nose - rear - 0.271, 0x303038)
      for (let j = 0; j < 7; j++) {
        endRect(B, s * (width - 0.229), belt - 0.378 + j * 0.041, nose + 0.007, 0.11, 0.017, obsidian)
      }
    }
  }
  outsideMirrors(p, nose - 0.127, belt + 0.469)
  wipers(p, 0.53, belt + 0.036, nose - 0.012)
  driver(p, 0.457, belt + 0.501, top - 0.434)
  if (high) {
    B.bar(-0.451, belt + 0.179, rear + 0.264, 0.437, 0.705, 0.161, 0x252830)
    B.oval(-0.473, belt + 0.489, rear + 0.325, 0.161, 0.136, 0.074, 0x3d3f3f)
    B.bar(0, roof - 0.124, top - 0.104, 0.28, 0.116, 0.055, obsidian)
    for (let j = -1; j <= 1; j++)
      B.bar(0.132 * j, roof + 0.175, top - 0.004, 0.077, 0.038, 0.073, 0xe8ba78, turn)
  }
}
function cargoBack(p, top, bottom) {
  const { B, len: l, width: w, mid, high, type } = p
  const height = top - bottom
  if (!mid) return
  const two = type === 11
  const z = -l + 0.097
  B.bar(0, top + 0.008, z, 2 * w - 0.084, 0.091, 0.118, aluminium, alum)
  B.bar(0, bottom + 0.038, z, 2 * w - 0.067, 0.091, 0.116, 0x515554)
  B.bar(0, top + 0.016, z - 0.057, 0.374, 0.053, 0.04, 0xd41e13, stop)
  B.bar(0, bottom + height * 0.5, z - 0.026, 0.038, height, 0.041, tyre)
  for (let s of sides) {
    B.bar((w - 0.094) * s, bottom + height * 0.5, z, 0.066, height, 0.113, 0xb5bab8, alum)
    B.bar((w - 0.114) * s, top - 0.046, z - 0.056, 0.137, 0.088, 0.044, 0xd33422, stop)
    B.bar(s * 0.343, bottom + 0.296, z - 0.054, 0.214, 0.046, 0.042, obsidian)
    if (two) {
      B.bar((w - 0.124) * s, 1.401, z - 0.058, 0.119, 0.53, 0.071, 0xd72c16, stop)
      B.bar((w - 0.124) * s, 1.427, z - 0.106, 0.109, 0.108, 0.041, ivory, turn)
    } else {
      const x = s * 0.32
      B.rod([x, bottom + 0.092, z - 0.076], [x, top - 0.032, z - 0.076], 0.027, aluminium, steel, 8)
      B.bar(0.496 * s, bottom + 0.333, z - 0.112, 0.376, 0.061, 0.068, 0x44474a)
      if (high)
        for (let dz of [1, -1]) {
          B.bar(
            s * 0.739 + dz * 0.137,
            bottom + 0.188,
            z - 0.047,
            0.249,
            0.058,
            0.043,
            dz === 1 ? 0xce3b2a : ivory,
            foil,
          )
        }
    }
    if (high)
      for (let j of [0.09, 0.35, 0.74, 0.93]) {
        B.bar(s * (w - 0.183), bottom + height * j, z - 0.074, 0.193, 0.079, 0.056, aluminium, alum)
        if (!two) B.bar(s * 0.316, bottom + height * j, z - 0.077, 0.097, 0.071, 0.096, 0x757b7e, alum)
      }
  }
  endRect(B, 0.7, bottom + height * 0.54, z - 0.077, 0.606, 0.338, white, label + 5)
  endRect(B, -0.697, bottom + height * 0.807, z - 0.077, 0.607, 0.333, white, two ? label + 3 : label + 2)
}
function boxTruck(p) {
  const { B, len: l, width: w, height: h, mid, high } = p
  cab(p, l - 2.18)
  const front = l - 2.51,
    end = -l + 0.119
  const bottom = 1.165,
    top = h - 0.035,
    midpoint = (front + end) * 0.5
  mould(p, bottom, top - bottom, w, front, end, 0.072, 0xe1dfce, satin)
  if (mid) {
    const span = front - end
    wrapPanel(
      B,
      [
        [2.972, w - 0.33, l - 0.693, l - 2.176, 0.146],
        [3.49, w - 0.25, l - 1.344, l - 2.167, 0.17],
        [3.688, w - 0.173, l - 1.915, l - 2.295, 0.121],
      ],
      p.profile,
      white,
      paint,
    )
    B.bar(0, 3.033, front + 0.126, 1.254, 0.773, 0.368, 0xbabba9, satin)
    B.bar(0, 3.067, front + 0.316, 1.014, 0.423, 0.066, obsidian)
    for (let s of sides) {
      for (let y of [bottom + 0.069, top - 0.029])
        B.bar((w - 0.002) * s, y, midpoint, 0.077, 0.121, span, aluminium, alum)
      for (let z of [front - 0.044, end + 0.044])
        B.bar((w - 0.008) * s, (bottom + top) * 0.5, z, 0.071, top - bottom, 0.083, aluminium, alum)
      sideRect(B, (w + 0.017) * s, 2.585, midpoint, 4.254, 1.842, white, label + 2)
      sideRect(B, (w + 0.012) * s, 1.421, midpoint, span - 0.192, 0.114, white, paint)
      if (high) {
        for (let j = 0; j < 37; j++) {
          const z = mix(end + 0.161, front - 0.161, j / 36)
          for (let y of [top - 0.136, bottom + 0.221])
            B.oval((w + 0.008) * s, y, z, 0.012, 0.017, 0.015, aluminium, steel, 5, 3)
        }
        for (let j = 0; j < 19; j++) {
          const z = end + 0.201 + j * 0.303
          if (Math.abs(z - midpoint) > 2.14) B.bar(w * s, 2.557, z, 0.017, 2.021, 0.019, 0xbcb9af, alum)
        }
        B.rod([(w - 0.224) * s, 1.123, front], [(w - 0.224) * s, 1.123, end], 0.055, obsidian)
      }
    }
    for (let i = 0; i < 5; i++)
      B.bar(0, 2.894 + i * 0.088, front + 0.356, 1.009, 0.033, 0.037, 0x747775, alum)
  }
  cargoBack(p, top - 0.058, bottom)
}
function cargoVan(p) {
  const { B, len: l, width: w, height: h, mid, high } = p
  cab(p, l - 2.175)
  const f = l - 2.097,
    b = -l + 0.096,
    m = (f + b) * 0.5
  mould(p, 1.097, h - 1.097, w - 0.021, f, b, 0.13, white, paint, 0.079)
  if (mid) {
    for (let s of sides) {
      B.bar((w - 0.013) * s, 1.308, m, 0.042, 0.099, f - b - 0.152, obsidian)
      B.bar((w - 0.009) * s, 2.694, m, 0.051, 0.024, f - b - 0.354, 0x737980, alum)
      sideRect(B, (w - 0.015) * s, 2.043, m + 0.24, 2.722, 1.052, white, label + 3)
      B.bar((w - 0.011) * s, 1.343, f - 0.32, 0.071, 0.072, 0.281, tyre)
      if (high) {
        for (let z of [b + 0.266, f - 0.29]) B.bar((w - 0.019) * s, 1.976, z, 0.029, 1.279, 0.019, 0x212121)
        for (let z of [b + 1, f - 1]) B.bar((w - 0.303) * s, h + 0.008, z, 0.064, 0.105, 0.164, tyre)
      }
    }
    for (let z of [b + 1, f - 1]) B.bar(0, h + 0.072, z, 1.794, 0.058, 0.109, 0x989895, alum)
    if (high)
      for (let k = -2; k <= 2; k++) B.bar(k * 0.23, h, m, 0.037, 0.019, f - b - 0.216, 0x9b9b96, alum)
  }
  cargoBack(p, h - 0.126, 1.129)
}

function tanker(p) {
  const { B, len: l, width: w, mid, high } = p
  cab(p, l - 2.259)
  const a = l - 2.758,
    b = -l + 0.397
  const midline = 2.204,
    rad = 1.126
  const cross = high ? 46 : mid ? 23 : 12
  const q = (u, r, z) => [r * cos(u * tau), midline + r * 0.957 * sin(u * tau), z]
  const barrel = (z, d, r, paint, code = 0) =>
    B.patch(cross, 1, (u, v) => q(u, r, z + (v - 0.5) * d), paint, code, true)
  barrel((a + b) * 0.5, a - b, rad, 0xc3c5b9, steel)
  for (let side of sides) {
    const z = side === 1 ? a : b
    B.patch(
      cross,
      high ? 10 : mid ? 5 : 2,
      (u, v) => q(u, rad * cos(v * 1.569), z + side * 0.226 * sin(v * 1.569)),
      0xb4b8aa,
      steel,
      true,
    )
  }
  for (let site of [0.021, 0.277, 0.718, 0.979]) {
    const z = mix(b, a, site)
    barrel(z, 0.105, rad + 0.029, 0x31383a, alum)
    if (mid) barrel(z, 0.041, rad + 0.032, aluminium, steel)
    if (mid) {
      B.bar(0, 1.19, z, 2.036, 0.151, 0.157, 0x414849, alum)
      for (let s of sides) B.bar(0.901 * s, 1.342, z, 0.103, 0.401, 0.108, tyre)
    }
  }
  if (!mid) return
  B.bar(0, 1.128, b - 0.026, w * 1.967, 0.12, 0.442, aluminium, alum)
  for (let s of sides) {
    B.patch(
      1,
      high ? 16 : 6,
      (j, v) => {
        const an = (v - 0.5) * 0.941
        return [
          s * (rad + 0.014) * cos(an),
          midline + 0.957 * (rad + 0.014) * sin(an),
          mix(b + 0.301 * (a - b), b + 0.696 * (a - b), s === 1 ? 1 - j : j),
        ]
      },
      white,
      label + 4,
    )
    B.bar(s * 0.411, 3.267, (a + b) * 0.5, 0.227, 0.046, a - b - 0.348, aluminium, alum)
    B.rod([s * 0.521, 3.596, b + 0.263], [s * 0.521, 3.596, a - 0.266], 0.029, aluminium, steel)
    for (let j = 0; j < 6; j++) {
      const z = mix(b + 0.267, a - 0.269, j / 5)
      B.rod([s * 0.521, 3.248, z], [s * 0.521, 3.596, z], 0.023, aluminium, alum)
    }
    B.rod([s * 0.251, 1.236, b - 0.306], [s * 0.251, 3.378, b - 0.306], 0.036, aluminium, steel, 6)
    B.rod([s * 0.251, 3.378, b - 0.306], [s * 0.251, 3.365, b + 0.193], 0.032, aluminium, alum, 6)
    B.bar(s * 0.851, 1.121, b - 0.291, 0.385, 0.068, 0.056, ivory, foil)
  }
  for (let k = 0; k < 7; k++) {
    const y = 1.437 + k * 0.292
    B.rod([-0.255, y, b - 0.31], [0.255, y, b - 0.31], 0.023, aluminium, alum, 7)
  }
  for (let k of [0.16, 0.51, 0.854]) {
    const z = mix(b, a, k)
    B.rod([0, 3.181, z], [0, 3.389, z], 0.248, 0x4e5859, alum, 15)
    B.oval(0, 3.381, z, 0.307, 0.051, 0.294, 0xb3b4a9, steel, 15, 5)
  }
  if (high) {
    endRect(B, 0.604, 2.306, b - 0.229, 0.482, 0.269, white, label + 4)
    B.rod([-0.717, 1.274, b - 0.263], [-0.717, 1.274, a - 0.027], 0.052, 0x303e45, alum, 10)
    B.rod([-0.717, 1.291, b - 0.263], [-0.717, 1.758, b - 0.16], 0.056, 0x555854, steel, 10)
    B.oval(-0.717, 1.612, b - 0.228, 0.107, 0.087, 0.044, 0x8c301d, steel, 15, 5)
    for (let k = 0; k < 4; k++)
      B.bar(-0.708 + k * 0.48, 1.284, b - 0.261, 0.201, 0.084, 0.053, k % 2 ? 0x972714 : ivory, foil)
  }
}
function coach(p) {
  const { B, G, len: l, width: w, mid, high, profile: n } = p
  const f = l - 0.038,
    b = -l + 0.048
  // Cream waist, continuous dark band and a raised roof over the
  // saloon. The top and foot of the windscreen follow separate rakes.
  wrapPanel(
    B,
    [
      [1.081, w - 0.018, f - 0.026, b + 0.023, 0.188],
      [1.137, w, f, b, 0.188],
      [1.846, w, f, b, 0.188],
      [1.893, w - 0.026, f - 0.024, b + 0.022, 0.169],
    ],
    n,
    ivory,
    satin,
    !p.inside,
  )
  wrapPanel(
    B,
    [
      [1.298, w + 0.004, f + 0.004, b - 0.004, 0.188],
      [1.383, w + 0.004, f + 0.004, b - 0.004, 0.188],
    ],
    n,
    white,
    paint,
    false,
  )
  wrapPanel(
    G || B,
    [
      [1.862, w - 0.016, f, b, 0.185],
      [2.259, w - 0.031, f - 0.037, b + 0.019, 0.201],
      [2.858, w - 0.066, f - 0.148, b + 0.07, 0.227],
      [3.068, w - 0.09, f - 0.221, b + 0.084, 0.239],
    ],
    n,
    0x5f7a7d,
    p.inside ? 71 : pane,
    false,
  )
  mould(p, 3.011, 0.231, w - 0.049, f - 0.157, b + 0.087, 0.217, white, paint, 0.063)
  if (!mid) {
    B.bar(0, 3.321, -0.568, 1.93, 0.22, 6.961, 0xbabbb6, alum)
    return
  }
  mould(p, 1.817, 0.092, w, f + 0.026, b, 0.193, 0x191f21, 0, 0.027, !p.inside)
  B.bar(0, 2.451, b + 0.071, 2.194, 1.147, 0.166, 0x192326)
  // The driver sits lower than the floor of the passenger saloon.
  B.bar(0, 1.086, f - 0.023, 2.036, 0.298, 0.094, white, paint)
  if (!p.inside) B.bar(0, 1.699, f - 0.744, 2.303, 0.077, 0.314, 0x2b3539)
  if (!p.inside) B.bar(0, 1.66, 0, 2.253, 0.301, 8.821, 0x24282b)
  B.bar(0, 2.89, f - 0.133, 1.775, 0.259, 0.122, obsidian)
  endRect(B, 0, 2.893, f - 0.058, 1.641, 0.223, white, p.inside ? 72 : label + 1)
  endRect(B, 0, 2.73, b - 0.021, 1.446, 0.251, white, p.inside ? 72 : label + 1)
  endRect(B, 0, 1.593, b - 0.043, 1.148, 0.354, white, label)
  for (let i = 0; i < 5; i++) {
    endRect(B, 0, 1.201 - i * 0.091, b - 0.066, 1.203, 0.044, obsidian)
    endRect(B, 0, 1.132 - i * 0.062, f + 0.039, 1.327, 0.034, obsidian)
  }
  B.bar(0, 3.31, -0.897, 1.927, 0.223, 6.729, ivory, alum)
  for (let z of [-3.825, 1.503]) {
    B.bar(0, 3.454, z, 1.562, 0.098, 0.759, 0xbcbebc, alum)
    if (high) {
      for (let x of [-0.347, 0.347]) {
        B.oval(x, 3.498, z, 0.32, 0.057, 0.311, 0x303031, 0, 15, 5)
        for (let j = -2; j < 3; j++) B.bar(x + 0.102 * j, 3.544, z, 0.042, 0.041, 0.54, 0x8d9191)
      }
    }
  }
  for (let s of sides) {
    B.bar((w - 0.031) * s, 2.416, b + 0.381, 0.103, 1.174, 0.471, 0x162027)
    B.rod([(w - 0.041) * s, 1.894, f - 0.191], [(w - 0.103) * s, 3.101, f - 0.382], 0.071, obsidian, 0, 8)
    B.bar((w - 0.038) * s, 3.041, -0.081, 0.074, 0.109, 11.253, obsidian)
    B.bar((w - 0.081) * s, 1.97, -4.042, 0.196, 0.146, 1.127, 0x373c42)
    for (let j = 0; j < 8; j++) {
      const z = 4.404 - j * 1.326
      B.bar((w - 0.044) * s, 2.449, z, 0.083, 1.13, 0.079, 0x12171b)
      if (high) {
        B.bar((w - 0.16) * s, 2.402, z + 0.044, 0.053, 1.061, 0.113, 0x78442a, p.inside ? 75 : 0)
        B.bar((w - 0.187) * s, 2.402, z - 0.017, 0.032, 1.045, 0.091, 0x57311e, p.inside ? 75 : 0)
        B.bar((w - 0.17) * s, 2.179, z + 0.024, 0.06, 0.078, 0.177, 0xa99056)
      }
    }
    sideRect(B, s * (w + 0.009), 1.612, -0.383, 2.375, 0.414, white, label)
    for (let j = 0; j < 4; j++) {
      const z = 2.132 - j * 1.285
      B.bar((w - 0.011) * s, 0.874, z, 0.023, 0.736, 1.261, 0xd8d5bd)
      B.bar(w * s, 1.09, z, 0.024, 0.071, 0.185, 0x383b39)
      if (high) {
        B.bar((w + 0.008) * s, 1.104, z, 0.024, 0.026, 0.146, aluminium, steel)
        for (let dz of [-0.419, 0.419])
          B.bar((w - 0.002) * s, 0.538, z + dz, 0.031, 0.048, 0.117, 0x6d7479, alum)
      }
    }
    if (s < 0) {
      const x = -w
      B.bar(x, 1.686, f - 0.902, 0.023, 2.377, 0.843, obsidian)
      for (let dz of [-0.209, 0.209])
        B.bar(x - 0.015, 1.792, f - 0.902 + dz, 0.018, 2.037, 0.375, 0x314049, pane)
      B.bar(x, 0.446, f - 0.902, 0.171, 0.083, 0.861, 0x7b7b76, alum)
    } else if (high) sideRect(B, w + 0.013, 0.853, f - 0.94, 0.523, 0.254, white, label + 6)
    B.bar(s * (w - 0.174), 2.004, b - 0.011, 0.108, 0.451, 0.095, 0xaa210e, stop)
    B.bar(s * (w - 0.164), 2.021, b - 0.064, 0.086, 0.115, 0.034, 0xde9032, turn)
    if (high) {
      B.bar(s * 0.781, 2.976, -0.653, 0.067, 0.048, 9.177, ivory, bulb)
      B.bar(s * 0.884, 2.818, -0.636, 0.228, 0.113, 9.292, 0x5a554e)
      for (let j = 0; j < 4; j++)
        sideRect(B, s * (w + 0.013), 1.632 - j * 0.071, -5.064, 0.892, 0.027, 0x2a3030)
    }
  }
  outsideMirrors(p, f - 0.071, 2.346)
  wipers(p, 0.331, 1.876, f + 0.009)
  if (!p.inside) driver(p, 0.587, 2.336, 5.075)
  if (high) saloon(p)
}
export function commercial(type, tier, inside = false) {
  const p = start(type, tier)
  p.inside = inside
  runningGear(p)
  if (type === 8) coach(p)
  else if (type === 9) boxTruck(p)
  else if (type === 10) tanker(p)
  else if (type === 11) cargoVan(p)
  lamps(p, true)
  lamps(p, false)
  sideLights(p, type === 8 ? 0.635 : 1.23, p.len - 0.323, -p.len + 0.292)
  return finish(p)
}
