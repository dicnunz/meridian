import {
  M,
  L,
  PI,
  tau,
  either,
  bevel,
  pivot,
  bead,
  soft,
  turned,
  disc,
  circle,
  pipe,
  patch,
  pathOf,
  oval,
  jewel,
  front,
  horizontal,
  tint,
  pull,
  panel,
  lip,
  turnedLeg,
  roundPath,
  sin,
  cos,
  abs,
  min,
  max,
  sqrt,
  hash,
  ink,
  steel,
  iron,
  brass,
  gold,
  jet,
  walnut,
  oak,
  chestnut,
  white,
  slate,
  ivory,
  bronze,
  copper,
  ebony,
  cloud,
  teal,
  sage,
  ash,
  cream,
  rose,
  clay,
  jade,
} from './craft.js'
import { stamp, occlusion } from './collect.js'
import { island, hotplate } from './hearth.js'
import { page, print } from '../stores/press.js'
export const kettle = { x: hotplate.x - 0.247, z: hotplate.z + 0.136, y: 0.951 }
export const teaTray = { x: island.x - 0.176, z: island.z + 0.054, y: island.y }
function pot(B) {
  const { x, y, z } = kettle
  pivot(B, x, y, z, 0, () => {
    const colour = 0xaacabc
    occlusion(B, 0, 0, 0, 0.141, 0.141)
    B.tube(0, 0.0, 0, 0.118, 0.006, iron, L.brushed, 22)
    turned(
      B,
      0,
      0.003,
      0,
      [
        [0.109, 0.0],
        [0.119, 0.006],
        [0.125, 0.019],
        [0.124, 0.057],
        [0.113, 0.094],
        [0.093, 0.136],
        [0.076, 0.149],
        [0.072, 0.16],
        [0.064, 0.163],
        [0.057, 0.17],
        [0.02, 0.181],
        [0.001, 0.184],
      ],
      (i, k) => (k < 1 || k === 7 ? steel : k === 5 ? brass : colour),
      (i, k) => (k < 1 || k === 7 ? L.nickel : k === 5 ? M.brass : L.glaze),
      25,
    )
    for (let i = 0; i < 2; i++) B.tube(0, 0.014 + i * 0.014, 0, 0.1256, 0.006, 0x527875, L.glaze, 24)
    B.tube(0, 0.183, 0, 0.011, 0.024, brass, M.brass, 12)
    jewel(B, 0, 0.211, 0, 0.022, 0.016, ebony, L.grain, 14, 6)
    for (let s of either) {
      B.box(s * 0.093, 0.136, 0, 0.026, 0.016, 0.047, brass, M.brass)
      bead(B, [s * 0.102, 0.133, 0], [s * 0.123, 0.266, 0], 0.009, steel, L.nickel, 8)
      B.tube(s * 0.109, 0.156, 0, 0.011, 0.021, bronze, M.brass, 9)
    }
    pipe(
      B,
      [
        [-0.123, 0.266, 0],
        [-0.114, 0.297, 0],
        [-0.088, 0.319, 0],
        [-0.029, 0.334, 0],
        [0.029, 0.334, 0],
        [0.088, 0.319, 0],
        [0.114, 0.297, 0],
        [0.123, 0.266, 0],
      ],
      0.015,
      ebony,
      L.grain,
      12,
    )
    for (let s of either) bead(B, [s * 0.111, 0.289, 0], [s * 0.117, 0.278, 0], 0.017, brass, M.brass, 11)
    // Rolled spout, black mouth and the copper whistle.
    pipe(
      B,
      [
        [0.08, 0.049, 0.031],
        [0.139, 0.081, 0.043],
        [0.167, 0.121, 0.049],
        [0.183, 0.138, 0.056],
        [0.189, 0.169, 0.056],
      ],
      (t) => 0.017 + 0.023 * (1 - t) ** 2,
      colour,
      L.glaze,
      13,
    )
    B.tube(0.189, 0.167, 0.056, 0.022, 0.014, brass, M.brass, 14)
    B.tube(0.189, 0.181, 0.056, 0.017, 0.002, jet, L.rib, 14)
    bead(B, [0.168, 0.182, 0.056], [0.154, 0.193, 0.056], 0.006, brass, M.brass)
    for (let a of either) {
      B.tube(0.189 + a * 0.019, 0.17, 0.054, 0.004, 0.016, bronze, M.brass, 7)
    }
    // Faint circular field when this ring is switched on.
    pipe(
      B,
      pathOf(38, (t) => [0.131 * sin(tau * t), -0.001, 0.131 * cos(tau * t)]),
      0.0024,
      0xe75529,
      L.lamp,
      5,
    )
  })
}
function mortars(B, x, y, z, k) {
  pivot(B, x, y, z, 0, () => {
    const color = k % 2 ? walnut : 0x725037
    turned(
      B,
      0,
      0,
      0,
      [
        [0.038, 0.001],
        [0.041, 0.006],
        [0.041, 0.014],
        [0.038, 0.029],
        [0.035, 0.052],
        [0.026, 0.088],
        [0.026, 0.115],
        [0.037, 0.132],
        [0.036, 0.144],
        [0.019, 0.149],
        [0.018, 0.154],
        [0.039, 0.163],
        [0.042, 0.19],
        [0.03, 0.219],
        [0.003, 0.222],
      ],
      (i, j) => (j === 3 || j === 8 ? gold : color),
      (i, j) => (j === 3 || j === 8 ? M.brass : L.oak),
      14,
    )
    B.tube(0, 0.22, 0, 0.01, 0.014, steel, L.knurl, 11)
    occlusion(B, 0, 0, 0, 0.043, 0.043)
  })
}
function orange(B, x, y, z, r, col, seed) {
  pivot(B, x, y, z, seed, () => {
    oval(B, 0, 0, 0, r, r * 0.96, r, col, M.fruit, 14, 9, seed * 0.953)
    B.tube(0, 0.896 * r, 0, 0.008, r * 0.128, 0x365327, L.foliage, 7)
    B.beam([0, 0.917 * r, 0], [0.29 * r, 1.136 * r, 0], 0.003, 0x725330, L.grain)
    if (seed > 0.171) oval(B, 0.49 * r, 1.132 * r, 0, 0.04, 0.006, 0.017, sage, L.foliage, 9, 4, 0.083)
  })
}
function stillLife(B) {
  const orangeCol = 0xe58733,
    pink = 0xb04724
  pivot(B, island.x - 0.945, island.y, island.z - 0.126, -0.196, () => {
    turned(
      B,
      0,
      0,
      0,
      [
        [0.097, 0],
        [0.103, 0.018],
        [0.103, 0.029],
        [0.148, 0.04],
        [0.233, 0.09],
        [0.249, 0.133],
        [0.246, 0.142],
        [0.237, 0.141],
        [0.217, 0.106],
        [0.162, 0.073],
        [0.088, 0.054],
        [0.001, 0.052],
      ],
      (i, k) => (k === 6 ? gold : teal),
      (i, k) => (k === 6 ? M.brass : L.glaze),
      32,
    )
    for (let k = 0; k < 8; k++) {
      let a = (k * tau) / 8,
        r = 0.159
      orange(
        B,
        sin(a) * r,
        0.139 + 0.013 * sin(a * 5.17),
        cos(a) * r,
        0.058 + 0.006 * hash(182, k),
        [orangeCol, pink, 0xe9b239][k % 3],
        a,
      )
    }
    for (let k = 0; k < 4; k++) {
      let a = k * 1.619
      orange(
        B,
        0.089 * cos(a),
        0.183 + 0.01 * sin(a),
        sin(a) * 0.088,
        0.063,
        k % 2 ? orangeCol : 0x889551,
        PI * 0.293 + a,
      )
    }
    orange(B, 0.025, 0.23, -0.008, 0.061, 0xf49936, 1.828)
    occlusion(B, 0, 0, 0, 0.185, 0.185, 0, 0.531)
  })
  pivot(B, island.x + 0.749, island.y, island.z + 0.044, 0.113, () => {
    // End-grain board, bread scored before baking and a glass jar.
    soft(B, 0, 0.022, 0, 0.813, 0.044, 0.462, 0.018, oak, L.oak)
    for (let j = -4; j <= 4; j++) {
      B.box(
        j * 0.081,
        0.021,
        0.231,
        0.041,
        0.031,
        0.002,
        tint(chestnut, 0.992 + 0.19 * hash(j, 191)),
        L.grain,
      )
      B.box(j * 0.081, 0.045, 0, 0.001, 0.001, 0.398, 0x784623, L.grain)
    }
    B.tube(0.357, 0.043, 0.171, 0.022, 0.003, brass, M.brass, 15)
    B.tube(0.357, 0.046, 0.171, 0.016, 0.003, ebony, L.grain, 15)
    stamp(B, 'rye', -0.141, 0.045, 0.014, 0.071, 1.108, 3)
    stamp(B, 'preserve', 0.117, 0.046, -0.091, 0.039, 0.981, 2)
    stamp(B, 'roll', 0.174, 0.045, 0.088, 0.366, 0.862, 64)
    for (let j = 0; j < 34; j++) {
      const t = hash(173, j),
        u = hash(65, j)
      const little = 0.0016 + 0.0028 * t
      oval(
        B,
        0.132 + (0.43 * u - 0.208),
        0.05,
        (t - 0.5) * 0.392,
        little * 1.78,
        little,
        little,
        0xb07139,
        L.bone,
        6,
        3,
        t * 0.148,
      )
    }
    occlusion(B, 0, 0, 0, 0.414, 0.233, 0, 0.513)
  })
  stamp(B, 'teapot', teaTray.x - 0.056, island.y, teaTray.z - 0.202, PI - 0.418, 0.874, 4)
  stamp(B, 'cup', teaTray.x - 0.193, island.y, teaTray.z + 0.113, 0.147, 0.972, 4)
  stamp(B, 'blackCup', teaTray.x + 0.137, island.y, teaTray.z + 0.087, -0.601, 0.982, 7)
  // Butter cloth, folded in quarters.
  for (let a = 0; a < 3; a++) {
    bevel(
      B,
      island.x - 0.878,
      island.y + 0.006 + a * 0.008,
      island.z + 0.24,
      0.281,
      0.013,
      0.241,
      0.006,
      0xbac5b0,
      L.plaid,
      { coarse: true, wave: 0.004, roll: 0.018 },
    )
  }
}
function wallShelf(B) {
  pivot(B, -5.712, 0, -9.574, PI * 0.5, () => {
    const levels = [1.35, 1.798, 2.242]
    for (let y of levels) {
      B.box(0, y - 0.023, 0.156, 1.618, 0.046, 0.339, walnut, L.oak)
      B.box(0, y - 0.021, 0.323, 1.619, 0.016, 0.009, brass, M.brass)
      for (let s of either) {
        B.beam([s * 0.579, y - 0.281, 0.019], [s * 0.579, y - 0.061, 0.263], 0.026, brass, M.brass)
        B.box(s * 0.579, y - 0.154, 0.014, 0.037, 0.239, 0.032, bronze, M.brass)
        B.box(s * 0.579, y - 0.059, 0.151, 0.04, 0.029, 0.281, gold, M.brass)
      }
    }
    for (let j = 0; j < 3; j++)
      stamp(B, 'preserve', 0.261 + 0.164 * j, levels[0], 0.166, -0.03 + j * 0.083, 1, j + 1)
    stamp(B, 'coffeeTin', 0.036, levels[0], 0.163, 0.308, 0.983, 2)
    stamp(B, 'cider', -0.139, levels[0], 0.166, 0.037, 1, 3)
    stamp(B, 'pressPot', -0.399, levels[0], 0.156, 0.072, 1, 7)
    stamp(B, 'teaTin', -0.647, levels[0], 0.19, 0.476, 1.031, 1)
    for (let s of either) stamp(B, 'cup', 0.588 + 0.123 * s, levels[1], 0.151, 0.18 * s, 0.903, s + 5)
    stamp(B, 'teapot', 0.11, levels[1], 0.144, -0.073, 1.06, 6)
    for (let j = 0; j < 5; j++) {
      const ox = j === 4 ? 0.029 : 0
      turned(
        B,
        -0.304 + ox,
        levels[1] + 0.031 * j,
        0.169,
        [
          [0.053, 0],
          [0.066, 0.002],
          [0.099, 0.034],
          [0.118, 0.067],
          [0.109, 0.068],
          [0.085, 0.039],
          [0.058, 0.016],
          [0.0, 0.015],
        ],
        ivory,
        L.glaze,
        18,
      )
    }
    stamp(B, 'vase', -0.633, levels[1], 0.157, 0.667, 0.956, 3)
    stamp(B, 'urn', -0.644, levels[2], 0.169, 0.127, 0.991, 7)
    for (let i = 0; i < 4; i++) stamp(B, 'carton', -0.356 + i * 0.179, levels[2], 0.133, 0.017, 1.003, i)
    stamp(B, 'aloe', 0.561, levels[2], 0.187, -0.257, 0.901, 4)
  })
}
function counter(B) {
  mortars(B, -3.486, 0.924, -11.126, 2)
  mortars(B, -3.366, 0.924, -11.166, 1)
  stamp(B, 'coffeeTin', -4.384, 0.923, -11.021, -0.066, 0.846, 2)
  stamp(B, 'handmill', -4.611, 0.923, -10.937, 0.174, 0.947, 3)
  stamp(B, 'reserve', -1.858, 0.923, -11.087, -0.418, 1.141, 2)
  stamp(B, 'cider', -2.052, 0.923, -11.13, 0.373, 0.847, 4)
  pivot(B, -1.851, 0.923, -10.791, 0.17, () => {
    turned(
      B,
      0,
      0,
      0,
      [
        [0.039, 0.002],
        [0.064, 0.004],
        [0.071, 0.013],
        [0.074, 0.026],
        [0.086, 0.119],
        [0.083, 0.132],
        [0.079, 0.135],
        [0.074, 0.126],
        [0.069, 0.017],
        [0.001, 0.016],
      ],
      0xe2c5a8,
      L.glaze,
      18,
    )
    B.tube(0, 0.126, 0, 0.087, 0.009, brass, M.brass, 18)
    B.tube(0, 0.137, 0, 0.07, 0.008, 0x392519, L.grain, 14)
    occlusion(B, 0, 0, 0, 0.079, 0.079)
    for (let j = 0; j < 8; j++) {
      const a = (j * tau) / 8,
        t = 0.034 + 0.028 * hash(17, j),
        x = t * sin(a),
        z = t * cos(a)
      const v = 0.255 + 0.111 * hash(916, j)
      bead(B, [0, 0.131, 0], [1.39 * x, v, 1.39 * z], 0.006, chestnut, L.grain, 7)
      oval(B, x * 1.544, v, z * 1.544, 0.021, 0.049, 0.009, 0x377041, L.foliage, 9, 4, -sin(a) * 0.554)
      oval(
        B,
        x * 1.671,
        0.219 + 0.042 * hash(128, j),
        z * 1.601,
        0.027,
        0.042,
        0.012,
        0x6a9642,
        L.foliage,
        8,
        4,
        cos(a) * 1.416,
      )
    }
  })
}
export function settingsForTwo(B) {
  pot(B)
  stillLife(B)
  counter(B)
  wallShelf(B)
}
