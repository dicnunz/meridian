import {
  C,
  M,
  PI,
  tau,
  arc,
  blade,
  circle,
  flash,
  globeLamp,
  jewel,
  spline,
  plate,
  stud,
  disc,
} from './iron.js'
import { pivot, pipe, pathOf, turned } from '../craft.js'
const y = 9.284
export const timepiece = { centre: y, small: 0.831 }
function clockFace(B) {
  // The dials face in opposite directions but both read clockwise.
  // Deep brass lips leave a real shadow on the opal glass.
  disc(B, 0, y, 0.292, 2.046, C.ivory, M.dial, 84)
  for (let [r, z, w, d, col, m] of [
    [2.166, 0.214, 0.308, 0.368, C.iron, M.iron],
    [2.262, 0.391, 0.133, 0.109, C.copper, M.brass],
    [2.156, 0.431, 0.114, 0.161, C.brass, M.brass],
    [2.074, 0.39, 0.084, 0.138, C.night, M.iron],
    [2.043, 0.417, 0.043, 0.131, C.bright, M.brass],
    [2.347, 0.128, 0.047, 0.322, C.rail, M.iron],
    [2.346, 0.335, 0.099, 0.099, C.brass, M.brass],
  ])
    circle(B, 0, y, z, r, w, d, col, m, 84)
  for (let i = 0; i < 60; i++) {
    const a = (i * tau) / 60,
      r = 2.156
    const x = r * Math.sin(a),
      h = y + r * Math.cos(a)
    if (i % 5 === 0) {
      circle(B, x, h, 0.53, 0.103, 0.044, 0.069, C.iron, M.iron, 10)
      jewel(B, x, h, 0.55, 0.077, 0.077, C.bright, M.brass, 8, 4)
    } else jewel(B, x, h, 0.519, 0.026, 0.026, C.copper, M.brass, 5, 2)
  }
}
function hands(B) {
  // Full relief rather than rotating a face texture. Each hand has a
  // coloured core, counterweight, pin and the depth to catch a glint.
  const ink = 0x101a20
  B.box(0, y + 0.586, 0.331, 0.106, 1.569, 0.037, ink, 101)
  B.box(0, y + 0.682, 0.352, 0.031, 1.185, 0.015, C.brass, 101)
  circle(B, 0, y + 1.147, 0.333, 0.122, 0.064, 0.043, ink, 101, 16)
  blade(B, [-0.08, y + 1.3, 0.333], [0.0, y + 1.484, 0.333], 0.047, 0.085, ink, 101)
  blade(B, [0.08, y + 1.3, 0.333], [0, y + 1.484, 0.333], 0.047, 0.085, ink, 101)
  B.box(0, y + 0.794, 0.39, 0.073, 2.159, 0.048, ink, 102)
  B.box(0, y + 0.91, 0.419, 0.026, 1.264, 0.016, C.bright, 102)
  circle(B, 0, y + 1.616, 0.391, 0.088, 0.044, 0.059, ink, 102, 14)
  B.box(0, y - 0.673, 0.37, 0.036, 0.641, 0.024, C.rust, 103)
  jewel(B, 0, y - 0.831, 0.388, 0.058, 0.057, C.brown, M.iron, 10, 4)
  jewel(B, 0, y, 0.417, 0.144, 0.141, C.night, M.iron, 16, 7)
  jewel(B, 0, y, 0.546, 0.093, 0.091, C.brass, M.brass, 16, 6)
}
function neck(B) {
  // A finial, winding key and yoke above and below the case.
  turned(
    B,
    0,
    y + 2.33,
    0,
    [
      [0.518, 0.0],
      [0.421, 0.156],
      [0.372, 0.206],
      [0.337, 0.418],
      [0.298, 0.587],
      [0.417, 0.697],
      [0.464, 0.741],
      [0.33, 0.813],
    ],
    C.iron,
    M.iron,
    22,
  )
  turned(
    B,
    0,
    y + 2.33,
    0,
    [
      [0.342, 0.234],
      [0.346, 0.275],
      [0.347, 0.382],
      [0.311, 0.431],
    ],
    C.brass,
    M.brass,
    22,
  )
  turned(
    B,
    0,
    y - 2.86,
    0,
    [
      [0.041, 0.0],
      [0.23, 0.159],
      [0.252, 0.225],
      [0.213, 0.284],
      [0.213, 0.359],
      [0.399, 0.415],
      [0.453, 0.494],
    ],
    C.brass,
    M.brass,
    22,
  )
  jewel(B, 0, y - 2.859, 0, 0.091, 0.166, C.iron, M.iron, 12, 6)
  circle(B, 0, y + 3.441, 0, 0.356, 0.148, 0.284, C.brass, M.brass, 20)
  B.box(0, 17.594, 0, 0.162, 9.421, 0.313, C.iron, M.iron)
  for (let k = 0; k < 7; k++) B.box(0, 13.586 + k * 1.346, 0, 0.272, 0.133, 0.371, C.brass, M.brass)
  for (let k of [-1, 1]) {
    B.beam([k * 0.29, 12.812, 0], [k * 5.127, 21.888, 0], 0.087, C.iron, M.iron)
    B.beam([k * 1.778, 10.861, 0], [k * 8.721, 21.511, 0], 0.092, C.rail, M.iron)
    // A fourth-order wave on the two openwork wings of the clock.
    const root = k * 2.296
    B.box(k * 2.56, y + 0.154, 0, 0.66, 0.332, 0.405, C.iron, M.iron)
    B.box(k * 2.928, y + 0.159, 0, 0.102, 0.468, 0.523, C.brass, M.brass)
    B.beam([k * 2.923, y + 0.159, 0], [k * 10.206, 10.538, 0], 0.152, C.iron, M.iron)
    B.beam([k * 10.206, 10.538, 0], [k * 14.9, 11.421, 0], 0.179, C.iron, M.iron)
    B.beam([k * 2.743, y - 0.238, 0], [k * 14.862, 11.103, 0], 0.053, C.brass, M.brass)
    for (let i = 0; i < 10; i++) {
      const t = (i + 0.5) / 10
      const x = k * (2.903 + 11.89 * t)
      const h = y + 0.167 + 1.914 * t
      B.beam([x, h - 0.325, 0], [x, h + 0.097, 0], 0.064, C.rail, M.iron)
      if (i === 5 || i === 8) B.beam([x, h, 0], [x, i === 5 ? 21.881 : 17.175, 0], 0.061, C.iron, M.iron)
    }
    for (let side of [-1, 1]) {
      const z = side * 0.176
      spline(
        B,
        [k * 2.006, 10.719, z],
        [k * 4.292, 12.591, z],
        [k * 7.124, 9.914, z],
        [k * 12.611, 11.098, z],
        0.092,
        C.iron,
        M.iron,
        20,
        6,
      )
      spline(
        B,
        [k * 2.221, 10.644, z],
        [k * 4.734, 12.33, z],
        [k * 6.914, 9.823, z],
        [k * 11.991, 10.914, z],
        0.046,
        C.brass,
        M.brass,
        18,
        5,
      )
      spline(
        B,
        [root, 9.419, z],
        [k * 3.36, 8.091, z],
        [k * 4.181, 8.633, z],
        [k * 5.973, 9.762, z],
        0.082,
        C.iron,
        M.iron,
        12,
        6,
      )
      circle(B, k * 3.323, 10.252, z, 0.729, 0.129, 0.18, C.iron, M.iron, 22)
      circle(B, k * 4.72, 10.292, z, 0.441, 0.102, 0.157, C.copper, M.brass, 18)
      circle(B, k * 5.679, 10.322, z, 0.243, 0.073, 0.143, C.brass, M.brass, 14)
      circle(B, k * 3.627, 8.993, z, 0.246, 0.077, 0.137, C.brass, M.brass, 14)
      jewel(B, k * 3.328, 10.236, z, 0.154, 0.152, C.brass, M.brass, 9, 5)
      for (const dy of [-0.719, 0.719])
        B.beam([k * 3.328, 10.236, z], [k * (3.328 + dy), 10.236, z], 0.058, C.rail, M.iron)
    }
    turned(
      B,
      k * 3.337,
      0,
      0,
      [
        [0.111, 10.921],
        [0.241, 11.223],
        [0.202, 11.348],
        [0.167, 11.44],
      ],
      C.brass,
      M.brass,
      10,
    )
    jewel(B, k * 3.337, 11.496, 0, 0.137, 0.247, C.iron, M.iron, 9, 6)
  }
}
export function timepieceModel(stock) {
  const B = stock('clock', { max: 159 })
  const H = stock('hands', { max: 159, live: true, cast: false })
  circle(B, 0, y, 0, 2.283, 0.165, 0.643, C.rail, M.iron, 84)
  for (let t of [0, PI]) {
    pivot(B, 0, 0, 0, t, () => clockFace(B))
    pivot(H, 0, 0, 0, t, () => hands(H))
  }
  neck(B)
}
export const turnHands = `
  float which=floor(tint.w+.5);
  if(which>=101.&&which<=103.){
    vec2 pivot=vec2(.0,9.284-(which==103.?.831:.0));
    float t=(which==101.?gardenHands.x:which==102.?gardenHands.y:gardenHands.z)*sign(p.z);
    vec2 q=p.xy-pivot;
    p.xy=pivot+mat2(cos(t),-sin(t),sin(t),cos(t))*q;
  }`
