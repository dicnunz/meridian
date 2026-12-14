import { C, M, tau, circle, stud, disc, blade } from '../iron.js'
import { badge } from './optics.js'
import { card } from './labels.js'
import { counters, hallPt } from '../market/address.js'
import { moulding } from '../market/fixture.js'
const midnight = 0x152c39,
  enamel = 0x223f52,
  white = 0xf4e8c9
const centre = 3.834,
  aperture = 4.178,
  pin = 0.492
const { sin, cos } = Math
function blades(motor, B, x, y, z) {
  const cols = [0x70482a, 0xa5763c, 0xbf8b42, 0x956532, 0x754825, 0x91603d, 0xad7844, 0x89552d, 0xb27846]
  for (let i = 0; i < 9; i++) {
    const a = (i * tau) / 9
    const at = (u, v, d = 0) => [
      x + u * cos(a) - v * sin(a),
      y + v * cos(a) + u * sin(a),
      z + 0.019 - u * 0.043 + d,
    ]
    motor.quad(
      at(-0.541, 0.259),
      at(0.174, 0.259),
      at(0.151, 0.546),
      at(-0.392, 0.546),
      cols[i],
      124 + i,
      0.63,
      0.521,
    )
    motor.quad(
      at(-0.541, 0.259, 0.001),
      at(0.174, 0.259, 0.001),
      at(0.173, 0.271, 0.001),
      at(-0.534, 0.271, 0.001),
      C.bright,
      124 + i,
      0.63,
      0.013,
    )
    stud(B, ...at(0, pin, 0.077), 0.027)
  }
}
const [px, py, pz] = hallPt(counters.annex, aperture, centre)
// Each leaf turns in the display plane around its own hinge. Closing
// and reopening follows the wind lever of an old leaf shutter.
export const diaphragm = `
 if(which>=124. && which<=132.) {
   float a=(which-124.)*6.28318530718/9.;
   vec2 origin=vec2(${pz.toFixed(4)},${py})+vec2(-sin(a),cos(a))*${pin};
   float wound=fract(clock*.102);
   float phase=smoothstep(.07,.193,wound)*(1.-smoothstep(.69,.769,wound));
   float snap=1.-smoothstep(.0,.016,abs(wound-.471));
   float b=1.025-.888*(phase-snap);
   p.zy=origin+mat2(cos(b),sin(b),-sin(b),cos(b))*(p.zy-origin);
 }`
export function sign(stock, B, T, D) {
  const motor = stock('iris', { live: true, max: 94, cast: false })
  motor.origin(...counters.annex)
  B.box(0, centre, 2.118, 10.911, 1.642, 0.287, midnight, M.iron)
  for (let i = 0; i < 66; i++) {
    let x = (i - 32.5) * 0.162
    T.box(x, centre, 2.264, 0.119, 1.504, 0.059, enamel, M.iron)
  }
  for (let k of [-1, 1]) {
    B.box(0, centre + 0.821 * k, 2.168, 11.061, 0.092, 0.431, midnight, M.iron)
    B.box(0, centre + 0.772 * k, 2.342, 10.962, 0.046, 0.132, C.brass, M.brass)
    B.box(0, centre + 0.71 * k, 2.311, 10.961, 0.016, 0.093, C.bright, M.brass)
    B.box(k * 5.401, centre, 2.25, 0.103, 1.477, 0.263, C.brass, M.brass)
  }
  B.box(0, centre, 2.316, 6.164, 1.436, 0.112, C.brass, M.brass)
  B.box(0, centre, 2.375, 6.127, 1.392, 0.023, C.night, M.iron)
  card(B, 0, centre, 2.389, 6.068, 1.365, 'lucent', true)
  // Oversized optical assembly with animated diaphragm, and a register
  // scale with alternating stops milled into both medallions.
  for (let side of [-1, 1]) {
    const x = side * aperture
    disc(B, x, centre, 2.296, 0.706, midnight, M.iron, 48)
    for (let [r, d, h, z, c, m] of [
      [0.696, 0.179, 0.044, 2.366, C.brass, M.brass],
      [0.641, 0.158, 0.092, 2.353, C.night, M.iron],
      [0.558, 0.102, 0.096, 2.387, white, M.bone],
      [0.491, 0.193, 0.115, 2.419, C.brass, M.brass],
      [0.441, 0.079, 0.019, 2.482, C.night, M.iron],
      [0.425, 0.067, 0.023, 2.499, C.bright, M.brass],
    ])
      circle(B, x, centre, z, r, h, d, c, m, 48)
    for (let i = 0; i < 60; i++) {
      let a = (tau * i) / 60
      const at = (r) => [x + r * cos(a), centre + r * sin(a), 2.445]
      blade(
        T,
        at(i % 5 ? 0.64 : 0.604),
        at(0.679),
        0.026,
        i % 5 ? 0.009 : 0.021,
        i % 5 ? C.brass : C.cream,
        M.brass,
      )
    }
    if (side === 1) {
      disc(B, x, centre, 2.303, 0.457, C.lamp, M.bulb, 40)
      blades(motor, B, x, centre, 2.414)
    } else {
      badge(B, x, centre, 2.461, 0.469, 'shutter', 48)
      for (let i = 0; i < 9; i++) {
        let a = (i * tau) / 9
        stud(T, x + 0.493 * cos(a), centre + 0.493 * sin(a), 2.523, 0.028)
      }
    }
  }
}
