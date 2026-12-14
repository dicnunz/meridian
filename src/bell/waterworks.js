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
  deck,
} from './iron.js'
import { pivot, pipe, pathOf, patch, turned } from '../craft.js'

export const basin = { x: 8.061, z: -0.279, y: 0.46, r: 2.731, globe: 2.586, spouts: 16 }
export const valve = { x: basin.x - 2.706, z: basin.z, y: 0.936 }
export function bowl(B) {
  const coral = 0x815331,
    dark = 0x234842
  const form = (a, col, m, n = 64) => turned(B, 0, 0, 0, a, col, m, n)
  // Concave-sided stone basin. Real reveal on the rim opens onto
  // a submerged tiled well with no faces across the water surface.
  form(
    [
      [2.713, 0.0],
      [2.733, 0.067],
      [2.71, 0.124],
      [2.62, 0.185],
      [2.591, 0.257],
      [2.584, 0.316],
    ],
    C.stone,
    M.block,
  )
  form(
    [
      [2.603, 0.17],
      [2.596, 0.237],
      [2.604, 0.363],
      [2.62, 0.426],
      [2.671, 0.484],
    ],
    dark,
    M.tile,
  )
  form(
    [
      [2.611, 0.218],
      [2.639, 0.236],
      [2.611, 0.259],
    ],
    C.brass,
    M.brass,
  )
  form(
    [
      [2.638, 0.411],
      [2.674, 0.436],
      [2.669, 0.463],
    ],
    coral,
    M.copper,
  )
  form(
    [
      [2.631, 0.431],
      [2.743, 0.496],
      [2.773, 0.557],
      [2.765, 0.619],
      [2.696, 0.646],
      [2.401, 0.646],
      [2.362, 0.621],
      [2.354, 0.559],
      [2.364, 0.466],
    ],
    C.warm,
    M.lime,
  )
  form(
    [
      [2.371, 0.54],
      [2.361, 0.47],
      [2.361, 0.143],
      [0.356, 0.141],
    ],
    C.tide,
    M.tile,
  )
  form(
    [
      [2.354, 0.547],
      [2.341, 0.556],
      [2.349, 0.578],
    ],
    C.copper,
    M.brass,
  )
  form(
    [
      [2.669, 0.646],
      [2.657, 0.653],
      [2.627, 0.653],
      [2.619, 0.646],
    ],
    C.brass,
    M.brass,
  )
  B.column(0, 0.339, 0, 2.719, 0.678)
  // Pulling the bronze wheel opens the valve under the western lip.
  for (let i = 0; i < basin.spouts; i++) {
    pivot(B, 0, 0, 0, (i * tau) / basin.spouts, () => {
      B.tube(0, 0.378, 2.113, 0.098, 0.112, C.copper, M.brass, 10)
      B.tube(0, 0.483, 2.113, 0.06, 0.061, C.steel, M.steel, 10)
      B.tube(0, 0.528, 2.113, 0.047, 0.023, C.night, M.iron, 8)
      // Small sockets and amber ring around each outlet.
      B.tube(0, 0.461, 1.956, 0.078, 0.027, C.brass, M.brass, 9)
      B.tube(0, 0.487, 1.956, 0.049, 0.012, C.lamp, M.bulb, 8)
      circle(B, 0, 0.355, 2.611, 0.104, 0.021, 0.044, C.brass, M.brass, 12)
      jewel(B, 0, 0.354, 2.638, 0.063, 0.061, C.copper, M.copper, 7, 4)
      for (let s of [-1, 1]) {
        B.box(s * 0.213, 0.651, 2.527, 0.029, 0.011, 0.202, C.brass, M.brass)
        stud(B, s * 0.213, 0.661, 2.524, 0.022)
      }
    })
  }
  // Bearing pedestal, spill plate and internal pipe.
  form(
    [
      [0.648, 0.262],
      [0.631, 0.552],
      [0.557, 0.667],
      [0.477, 0.699],
      [0.424, 0.911],
      [0.384, 1.271],
      [0.498, 1.366],
    ],
    C.rail,
    M.iron,
    39,
  )
  for (let h of [0.592, 0.747, 1.239]) {
    let r = h < 0.69 ? 0.627 : h < 1 ? 0.494 : 0.449
    form(
      [
        [r - 0.064, h - 0.046],
        [r, h],
        [r - 0.026, h + 0.073],
      ],
      C.brass,
      M.brass,
      40,
    )
  }
  form(
    [
      [0.421, 1.257],
      [0.69, 1.334],
      [0.814, 1.431],
      [0.817, 1.472],
      [0.42, 1.433],
    ],
    C.copper,
    M.brass,
    42,
  )
  form(
    [
      [0.422, 1.357],
      [0.398, 1.483],
      [0.314, 1.592],
      [0.187, 1.743],
      [0.127, 1.995],
      [0.276, 2.086],
    ],
    C.iron,
    M.iron,
    32,
  )
  form(
    [
      [0.218, 1.675],
      [0.218, 1.734],
      [0.161, 1.746],
    ],
    C.brass,
    M.brass,
    24,
  )
  form(
    [
      [0.207, 1.914],
      [0.217, 1.961],
      [0.287, 2.01],
      [0.267, 2.098],
    ],
    C.brass,
    M.brass,
    24,
  )
  for (let i = 0; i < 16; i++) {
    pivot(B, 0, 0, 0, (i * PI) / 8, () => {
      B.beam([0, 0.693, 0.461], [0, 1.277, 0.386], 0.044, C.brass, M.brass)
      B.tube(0, 1.421, 0.711, 0.023, 0.052, C.steel, M.steel, 7)
      jewel(B, 0, 1.377, 0.714, 0.036, 0.034, C.lamp, M.bulb, 6, 3)
    })
  }
  pivot(B, 0, 0, 0, -PI * 0.5, () => {
    pipe(
      B,
      [
        [0, 0.171, 2.64],
        [0, 0.498, 2.821],
        [0, 0.77, 2.762],
        [0, 0.921, 2.693],
      ],
      0.079,
      C.copper,
      M.copper,
      10,
    )
    B.box(0, 0.902, 2.753, 0.586, 0.437, 0.074, C.tide, M.iron)
    for (let x of [-0.25, 0.25]) for (let y of [0.732, 1.071]) stud(B, x, y, 2.801, 0.036)
    B.box(0, 0.66, 2.829, 0.548, 0.042, 0.552, C.warm, M.lime)
    B.block(0, 0.551, 2.791, 0.627, 1.129, 0.49)
    globeLamp(B, 0, 1.276, 2.747, 0.117)
  })
}
function wheel(B) {
  // The material index selects a quarter-turn when the player releases
  // the water. The detent on the rim lets it be read from a distance.
  const z = 2.968
  circle(B, 0, 0.936, z, 0.236, 0.052, 0.047, 0xc24422, 104, 28)
  circle(B, 0, 0.936, z, 0.064, 0.038, 0.064, C.brass, 104, 12)
  for (let i = 0; i < 5; i++) {
    const a = (tau * i) / 5
    B.beam(
      [0, 0.936, z - 0.06],
      [0.219 * Math.sin(a), 0.936 + 0.219 * Math.cos(a), z],
      0.028,
      0xc84421,
      104,
    )
  }
  B.box(0, 1.171, z + 0.081, 0.043, 0.041, 0.166, C.copper, 104)
  jewel(B, 0, 1.171, z + 0.166, 0.037, 0.037, C.brass, 104, 7, 4)
}
function armillary(B) {
  // Free nested rings on three real axes. A glowing globe hangs in
  // the innermost gimbal and counterweights track the larger ellipse.
  const y = basin.globe
  circle(B, 0, y, 0, 1.081, 0.097, 0.087, C.copper, M.brass, 62)
  for (let i = 0; i < 48; i++) {
    const s = (tau * i) / 48
    const at = (r) => [Math.sin(s) * r, y + Math.cos(s) * r, 0.0]
    B.beam(at(1.071), at(i % 4 === 0 ? 1.197 : 1.141), 0.027, C.brass, M.brass)
    if (i % 4 === 0) jewel(B, ...at(1.184), 0.059, 0.06, C.brass, M.brass, 7, 4)
  }
  circle(B, 0, y, 0, 0.92, 0.048, 0.128, C.brass, 105, 62)
  circle(B, 0, y, 0, 0.721, 0.047, 0.073, C.tide, 106, 60)
  circle(B, 0, y, 0, 0.7, 0.029, 0.064, C.brass, 106, 60)
  jewel(B, 0, y, 0, 0.508, 0.471, 0xec9941, 107, 38, 21)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    const at = (r) => [Math.sin(a) * r, y + r * Math.cos(a), 0]
    jewel(
      B,
      ...at(0.926),
      i === 0 ? 0.087 : 0.046,
      i === 0 ? 0.118 : 0.048,
      i % 3 ? C.brass : C.pane,
      105,
      9,
      5,
    )
    B.beam(at(0.904), at(0.946), 0.057, C.mint, 105)
    if (i % 2 === 0) jewel(B, ...at(0.718), 0.073, 0.074, C.brass, 106, 9, 5)
  }
}
export function waterworks(stock) {
  const B = stock('basin', { max: 124 })
  const T = stock('gimbal', { max: 124, live: true })
  B.origin(basin.x, 0, basin.z)
  T.origin(basin.x, 0, basin.z)
  bowl(B)
  armillary(T)
  pivot(T, 0, 0, 0, -PI * 0.5, () => wheel(T))
}
export const machineMotion = `
 if(which>=104.&&which<=107.){
   vec3 origin=vec3(8.061,2.586,-.279);
   if(which==104.){
     float turn=waterClock.x*2.761;
     vec2 pt=p.yz-vec2(.936,-.279);
     p.yz=mat2(cos(turn),sin(turn),-sin(turn),cos(turn))*pt+vec2(.936,-.279);
   }else{
     float a=waterClock.y;
     vec3 q=p-origin;
     float first=which==105.?.0:which==106.?-.891:.239;
     float b=first*(a+.811);
     q.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*q.yz;
     float t=a*.71;
     q.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*q.xz;
     p=q+origin;
     rolled.yz=mat2(cos(b),sin(b),-sin(b),cos(b))*rolled.yz;
     rolled.xz=mat2(cos(t),sin(t),-sin(t),cos(t))*rolled.xz;
   }
 }`
