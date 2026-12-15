import { espresso } from './engine.js'
import { seamstress } from './seamstress.js'
import { foliage } from './foliage.js'
import { wheel } from './wheel.js'
import { pantry } from './pantry.js'
import {
  P,
  M,
  pi,
  tau,
  mask,
  disc,
  circle,
  bevel,
  pivot,
  remap,
  lining,
  turned,
  jewel,
  both,
  brass,
  gilt,
  ink,
  jet,
  bone,
  slate,
  bronze,
  steel,
  cream,
  deep,
  ivory,
  umber,
} from './palette.js'
import { print, page, sheet, PRESS } from './press.js'
import { optical } from './optician.js'
const white = 0xffffff,
  red = 0x953d29

function upright(B) {
  B.box(0, 0.13, 0, 0.046, 0.26, 0.182, white, P.calf)
  print(B, 0, 0.13, 0.09151, 0.046, 0.26, 0, 16, 2)
  B.quad(
    [-0.019, 0.26021, 0.086],
    [0.019, 0.26021, 0.086],
    [0.019, 0.26021, -0.086],
    [-0.019, 0.26021, -0.086],
    bone,
    M.paper,
  )
}
function book(B) {
  B.box(0, 0.132, 0, 0.183, 0.264, 0.042, white, P.calf)
  B.box(0.001, 0.133, 0, 0.177, 0.264, 0.032, bone, M.paper)
  print(B, 0, 0.132, 0.0216, 0.183, 0.264, 0, 16, 1)
  pivot(B, 0, 0, 0, pi, () => print(B, 0, 0.132, 0.0216, 0.183, 0.264, 0, 16, 14))
  B.box(-0.092, 0.132, 0.001, 0.006, 0.264, 0.046, white, P.calf)
  for (let h of [0.041, 0.212]) B.box(-0.092, h, 0.003, 0.007, 0.003, 0.043, gilt, M.brass)
}
function flatBook(B) {
  B.box(0, 0.024, 0, 0.221, 0.046, 0.277, bone, M.paper)
  for (let h of [0.002, 0.047]) B.box(0, h, 0, 0.226, 0.005, 0.281, white, P.calf)
  B.box(0, 0.025, 0.136, 0.226, 0.044, 0.011, white, P.calf)
  B.quad(
    [-0.113, 0.0005, 0.142],
    [0.113, 0.0005, 0.142],
    [0.113, 0.0495, 0.142],
    [-0.113, 0.0495, 0.142],
    sheet(0, 16, 2),
    PRESS,
  )
  remap(B, 1, 0, 1, 1, 0, 1, 0, 0)
  page(B, 0, 0.04996, 0, 0.226, 0.282, 0, 16, 1)
}
function newspaper(B) {
  B.box(0, 0.014, 0, 0.323, 0.027, 0.379, ivory, M.paper)
  for (let i = 0; i < 3; i++) {
    B.box(0, 0.006 + i * 0.011, 0, 0.326, 0.003, 0.381, bone, M.paper)
  }
  page(B, 0, 0.03, 0, 0.323, 0.379, 60, 4)
}
function folio(B) {
  // Oversize art books shown on a small easel.
  B.box(0, 0.014, 0.017, 0.336, 0.027, 0.189, umber, P.grain)
  B.box(0, 0.263, -0.012, 0.328, 0.476, 0.081, white, P.calf)
  B.box(0.001, 0.267, -0.011, 0.321, 0.469, 0.069, bone, M.paper)
  print(B, 0, 0.263, 0.029, 0.329, 0.476, 0, 16, 1)
  pivot(B, 0, 0, 0, pi, () => print(B, 0, 0.263, 0.0534, 0.329, 0.476, 0, 16, 14))
  B.box(-0.166, 0.266, -0.007, 0.008, 0.472, 0.082, white, P.calf)
  for (let s of both) B.box(0.122 * s, 0.046, 0.074, 0.026, 0.048, 0.044, brass, M.brass)
}
function cardRack(B) {
  B.box(0, 0.086, 0, 0.296, 0.159, 0.143, umber, P.grain)
  for (let i = 0; i < 3; i++) {
    let h = 0.087 + 0.061 * i,
      z = 0.051 - i * 0.064
    B.box(0, h, z, 0.281, 0.136, 0.034, bone, M.paper)
    for (let j of both) print(B, 0.068 * j, h, z + 0.018, 0.128, 0.126, 32 + (2 * i + (j === 1 ? 1 : 0)), 1)
    B.box(0, h - 0.04, z + 0.026, 0.301, 0.047, 0.017, bronze, M.brass)
  }
  B.box(0, 0.037, 0.079, 0.164, 0.052, 0.017, brass, M.brass)
  print(B, 0, 0.036, 0.089, 0.154, 0.043, 29, 1, 18)
}
function printBox(B, w, h, d, tile) {
  B.box(0, h * 0.5, 0, w, h, d, sheet(tile, 4, 13), PRESS)
  for (let k of both) {
    pivot(B, 0, 0, 0, k === 1 ? 0 : pi, () => {
      print(B, 0, h * 0.506, d * 0.5 + 0.0003, w * 0.97, h * 0.972, tile, 4)
    })
  }
  B.box(0, h * 0.981, 0, w * 1.003, h * 0.011, d * 1.012, gilt, M.brass)
  page(B, 0, h + 0.00036, 0, w * 0.936, d * 0.966, tile, 4, 5)
  for (let k of both)
    pivot(B, k * w * 0.5, 0, 0, pi * 0.5 * k, () => {
      print(B, 0, h * 0.54, 0.0003, d * 0.87, h * 0.683, tile, 4)
      B.box(0, h * 0.113, 0, d * 0.989, h * 0.061, 0.0021, bone, M.paper)
    })
}
function frame(B, square = false) {
  const w = 0.421,
    h = square ? 0.429 : 0.354
  B.box(0, h * 0.5, 0, w, h, 0.037, umber, P.grain)
  B.box(0, h * 0.5, 0.021, w - 0.024, h - 0.024, 0.009, bone, M.paper)
  lining(B, 0, h * 0.5, 0.03, w, h, 0.017, 0.018, 0.031, bronze, M.brass)
  lining(B, 0, h * 0.5, 0.035, w - 0.031, h - 0.031, 0.005, 0.005, 0.013, gilt, M.brass)
  print(B, 0, h * 0.5, 0.026, w - 0.082, h - 0.081, 32, 8, square ? 0 : 3)
  B.box(0, 0.017, -0.045, w * 0.77, 0.034, 0.151, umber, P.grain)
  B.beam([0, h * 0.67, -0.016], [0, 0.009, -0.119], 0.039, umber, P.grain)
}
function easel(B) {
  for (let sign of both)
    B.beam([0.207 * sign, 0.011, 0.0], [0.037 * sign, 0.564, 0], 0.028, 0x925233, P.grain)
  B.beam([0, 0.011, -0.189], [0, 0.534, 0], 0.033, 0xad733b, P.grain)
  B.box(0, 0.138, 0.024, 0.471, 0.027, 0.119, umber, P.grain)
  B.box(0, 0.546, 0, 0.139, 0.091, 0.046, bronze, M.brass)
  B.box(0, 0.331, 0.034, 0.417, 0.362, 0.032, bone, M.paper)
  print(B, 0, 0.331, 0.051, 0.406, 0.357, 32, 8, 3)
  B.box(0, 0.518, 0.037, 0.067, 0.034, 0.053, brass, M.brass)
}
export const catalogue = {
  espresso,
  ...optical,
  ...pantry,
  ...wheel,
  ...foliage,
  ...seamstress,
  upright,
  book,
  flatBook,
  folio,
  cardRack,
  newspaper,
  film: (B) => printBox(B, 0.111, 0.127, 0.096, 24),
  textile: (B) => printBox(B, 0.183, 0.192, 0.238, 44),
  beans: (B) => printBox(B, 0.139, 0.199, 0.107, 48),
  carton: (B) => printBox(B, 0.166, 0.201, 0.132, 52),
  landscape: (B) => frame(B),
  poster: (B) => frame(B, true),
  easel,
}
