import {
  P,
  M,
  pi,
  tau,
  disc,
  circle,
  pivot,
  bevel,
  remap,
  turned,
  jewel,
  both,
  brass,
  gilt,
  ink,
  bronze,
  steel,
  ivory,
  bone,
  milk,
  cream,
  oak,
  tint,
} from './palette.js'
import { patch, pipe } from '../../craft.js'
import { print, page, sheet, PRESS } from './press.js'
import { wrap } from './pantry.js'
import { drum } from './optician.js'

const { sin, cos, abs, pow, max } = Math
const white = 0xffffff,
  creamThread = 0xeacba4,
  twill = 0xa89278,
  ruby = 0x932c25

function hat(B, soft = false) {
  let brim = soft ? 0.154 : 0.193
  turned(
    B,
    0,
    0.004,
    0,
    [
      [0.077, 0.004],
      [brim - 0.017, 0.013],
      [brim, 0.031],
      [brim - 0.002, 0.036],
      [brim - 0.019, 0.022],
      [0.106, 0.013],
      [0.105, 0.071],
      [0.101, 0.11],
      [0.091, 0.127],
      [0.078, 0.135],
      [0.059, 0.118],
      [0.023, 0.125],
      [0.001, 0.129],
    ],
    soft ? white : 0xe9c68c,
    soft ? P.velvet : P.cloth,
    17,
  )
  turned(
    B,
    0,
    0.021,
    0,
    [
      [0.109, 0.002],
      [0.107, 0.026],
      [0.107, 0.036],
    ],
    soft ? ink : white,
    soft ? P.cloth : P.velvet,
    17,
  )
  B.box(0.074, 0.043, 0.077, 0.029, 0.039, 0.029, soft ? bronze : ink, M.iron)
  B.box(0.083, 0.042, 0.083, 0.019, 0.031, 0.025, gilt, M.brass)
  B.box(0.084, 0.043, 0.088, 0.011, 0.021, 0.018, ink, M.iron)
}
function bolt(B) {
  const r = 0.073
  turned(
    B,
    0,
    0,
    0,
    [
      [0.074, 0],
      [r, 0.346],
      [0.062, 0.354],
      [0.017, 0.358],
      [0.013, 0.34],
      [0.013, 0.289],
    ],
    white,
    P.velvet,
    13,
  )
  wrap(B, 0.075, 0.007, 0.338, 40, 4, tau, 14, 11)
  B.tube(0, 0.341, 0, 0.015, 0.027, twill, M.paper, 9)
  B.tube(0, 0.36, 0, 0.011, 0.009, ink, M.iron, 9)
  wrap(B, 0.076, 0.226, 0.057, 44, 4, 2.084, 9, 5)
  for (let y of [0.018, 0.316])
    turned(
      B,
      0,
      y,
      0,
      [
        [0.077, 0],
        [0.076, 0.006],
      ],
      creamThread,
      P.cloth,
      13,
    )
}
function bundle(B) {
  const w = 0.267,
    d = 0.176,
    h = 0.087
  bevel(B, 0, 0.048, 0.0, w, h, d, 0.03, white, P.velvet, { coarse: true, plump: 0.003 })
  B.box(0, 0.051, 0, 0.124, 0.093, 0.182, twill, M.paper)
  page(B, 0, 0.0986, 0, 0.116, 0.151, 40, 4, 11)
  print(B, 0, 0.051, 0.092, 0.116, 0.079, 44, 4)
  for (let k of both) B.box(k * 0.098, 0.047, 0, 0.011, 0.095, 0.179, bone, P.cloth)
}
function spool(B) {
  const r = 0.068
  B.tube(0, 0.014, 0, r - 0.011, 0.134, white, P.velvet, 14)
  B.tube(0, 0.0, 0, r, 0.014, oak, M.wood, 14)
  B.tube(0, 0.144, 0, r, 0.016, oak, M.wood, 14)
  B.tube(0, 0.156, 0, 0.034, 0.016, ivory, M.paper, 12)
  B.tube(0, 0.17, 0, 0.009, 0.003, ink, M.iron, 9)
  for (let j = 0; j < 6; j++)
    turned(
      B,
      0,
      0.021 + 0.021 * j,
      0,
      [
        [r - 0.01, 0],
        [r - 0.008, 0.006],
      ],
      white,
      P.velvet,
      11,
    )
}
function shirt(B, check = false) {
  const w = 0.251,
    d = 0.323
  const hue = check ? 0xe8dfc9 : white
  const mat = check ? P.fabric : P.velvet
  bevel(B, 0, 0.053, 0, w, 0.099, d, 0.024, hue, mat, { coarse: true, plump: 0.002 })
  if (check) {
    page(B, 0, 0.1034, 0, w - 0.039, d - 0.054, 40, 4, 11)
    print(B, 0, 0.054, d * 0.5 + 0.0008, w - 0.043, 0.07, 40, 4, 11)
  }
  B.box(0, 0.103, 0.013, 0.031, 0.007, 0.254, hue, mat)
  for (let i = 0; i < 4; i++) B.tube(0, 0.106, -0.039 + i * 0.051, 0.005, 0.004, bone, M.ceramic, 8)
  for (let s of both) {
    B.quad(
      [s * 0.019, 0.111, -0.041],
      [s * 0.053, 0.106, -0.009],
      [s * 0.087, 0.106, -0.097],
      [s * 0.061, 0.142, -0.139],
      hue,
      mat,
      0.07,
      0.11,
    )
    B.quad(
      [0, 0.123, -0.118],
      [s * 0.019, 0.111, -0.041],
      [s * 0.061, 0.142, -0.139],
      [0, 0.151, -0.148],
      hue,
      mat,
      0.06,
      0.11,
    )
    B.box(s * 0.108, 0.037, 0.012, 0.038, 0.041, 0.189, hue, mat)
  }
  B.box(0, 0.155, -0.132, 0.059, 0.006, 0.034, bone, M.paper)
  page(B, 0, 0.1584, -0.132, 0.053, 0.031, 46, 1, 5)
  B.box(0.071, 0.107, 0.029, 0.064, 0.004, 0.076, hue, mat)
  B.box(0.071, 0.109, -0.004, 0.064, 0.004, 0.007, creamThread, P.silk)
}
// The display dummy is made on a turned brass base. Elliptical
// cross-sections pull in the waist and flare the shoulders smoothly.
function mannequin(B) {
  turned(
    B,
    0,
    0,
    0,
    [
      [0.121, 0],
      [0.126, 0.012],
      [0.101, 0.027],
      [0.032, 0.043],
      [0.015, 0.069],
      [0.015, 0.193],
    ],
    bronze,
    M.brass,
    14,
  )
  let contour = [
    [0.182, 0.116, 0.081],
    [0.202, 0.121, 0.084],
    [0.244, 0.092, 0.068],
    [0.312, 0.089, 0.065],
    [0.381, 0.119, 0.079],
    [0.422, 0.14, 0.074],
    [0.451, 0.15, 0.066],
    [0.474, 0.119, 0.05],
    [0.487, 0.048, 0.042],
    [0.537, 0.047, 0.042],
  ]
  patch(
    B,
    16,
    contour.length - 1,
    (u, v, i, j) => {
      const t = u * tau
      let [y, x, z] = contour[j]
      let slope = j < 2 ? -0.15 : j === 7 ? 0.87 : j === 6 ? 0.63 : j === 2 ? 0.23 : j === 4 ? -0.4 : 0
      return [[x * sin(t), y, z * cos(t)], [z * sin(t), slope * 0.127, x * cos(t)], u * 0.62, y]
    },
    (i, j) => (j < 8 ? white : ivory),
    (i, j) => (j < 8 ? P.velvet : P.cloth),
  )
  for (let s of both) {
    B.quad(
      [0, 0.309, 0.066],
      [s * 0.094, 0.446, 0.051],
      [s * 0.049, 0.491, 0.016],
      [0, 0.461, 0.063],
      bone,
      P.cloth,
      0.083,
      0.178,
    )
    B.quad(
      [0, 0.301, 0.071],
      [s * 0.111, 0.432, 0.057],
      [s * 0.097, 0.461, 0.041],
      [s * 0.043, 0.47, 0.077],
      twill,
      P.fabric,
      0.116,
      0.183,
    )
    B.beam([s * 0.087, 0.265, 0.048], [s * 0.053, 0.271, 0.071], 0.009, cream, P.cloth)
  }
  for (let i = 0; i < 4; i++)
    disc(B, 0, 0.218 + i * 0.029, i === 0 ? 0.086 : 0.073, 0.0056, gilt, M.brass, 8)
  B.tube(0, 0.519, 0, 0.051, 0.02, oak, P.grain, 11, 0.039)
  jewel(B, 0, 0.555, 0, 0.021, 0.032, gilt, M.brass, 9, 4)
}
function sewingMachine(B) {
  bevel(B, 0, 0.032, 0, 0.46, 0.064, 0.233, 0.019, 0x703428, P.grain, { coarse: true })
  B.box(0, 0.066, 0, 0.413, 0.012, 0.205, ink, M.iron)
  B.box(-0.096, 0.074, 0.029, 0.134, 0.008, 0.112, steel, M.steel)
  bevel(B, 0.111, 0.177, 0, 0.102, 0.208, 0.091, 0.031, ink, M.iron, { coarse: true })
  turned(
    B,
    0.116,
    0.071,
    0,
    [
      [0.08, 0],
      [0.076, 0.021],
      [0.055, 0.044],
      [0.046, 0.081],
    ],
    ink,
    M.iron,
    12,
  )
  bevel(B, 0.004, 0.276, 0, 0.323, 0.083, 0.094, 0.024, ink, M.iron, { coarse: true })
  B.box(0.021, 0.28, 0.049, 0.181, 0.049, 0.008, gilt, M.brass)
  print(B, 0.021, 0.28, 0.054, 0.166, 0.041, 46, 1, 5)
  turned(
    B,
    -0.121,
    0.172,
    0,
    [
      [0.036, 0],
      [0.051, 0.046],
      [0.056, 0.112],
      [0.037, 0.141],
      [0.031, 0.15],
    ],
    ink,
    M.iron,
    12,
  )
  B.tube(-0.122, 0.105, 0.019, 0.008, 0.083, steel, P.glint, 9)
  B.tube(-0.122, 0.081, 0.019, 0.003, 0.039, brass, M.brass, 7)
  B.tube(-0.12, 0.18, 0, 0.041, 0.019, gilt, M.brass, 12)
  B.box(-0.117, 0.086, 0.018, 0.026, 0.01, 0.036, steel, M.steel)
  pivot(B, 0.189, 0.239, 0, pi * 0.5, () => {
    circle(B, 0, 0, 0.013, 0.092, 0.016, 0.021, ink, M.iron, 16)
    drum(B, 0, 0, -0.034, 0.023, 0.082, steel, P.glint, 10)
    disc(B, 0, 0, 0.048, 0.024, brass, M.brass, 11)
    for (let i = 0; i < 6; i++) {
      let a = (tau * i) / 6
      B.beam([0, 0, 0.01], [0.091 * cos(a), 0.091 * sin(a), 0.013], 0.011, bronze, M.brass)
    }
  })
  B.tube(0.071, 0.302, 0.0, 0.009, 0.114, brass, M.brass, 8)
  B.tube(0.071, 0.323, 0.0, 0.024, 0.071, ruby, P.cloth, 10)
  B.tube(0.071, 0.393, 0.0, 0.028, 0.009, gilt, M.brass, 11)
  B.beam([0.053, 0.372, 0.008], [-0.116, 0.347, 0.018], 0.0021, bone, P.cloth)
  B.beam([-0.116, 0.347, 0.018], [-0.122, 0.103, 0.022], 0.0021, bone, P.cloth)
}
export const seamstress = {
  straw: (B) => hat(B),
  fedora: (B) => hat(B, true),
  bolt,
  bundle,
  spool,
  shirt: (B) => shirt(B),
  checkShirt: (B) => shirt(B, true),
  mannequin,
  sewingMachine,
}
