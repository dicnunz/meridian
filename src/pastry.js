import { stools } from './roastery.js'
import { rng } from './land.js'
const porcelain = 0xf5edda,
  iron = 0x2e393a,
  copper = 0xc28252,
  chrome = 0x989793
const sides = [-1, 1],
  tau = 2 * Math.PI
export const rosette = `
 if(m==69.){
   vec2 u=(st-.5)*2.;
   float r=length(u);
   if(r>1.)discard;
   float foam=(noise((u+1.)*17.)-.45)*.178;
   float stem=1.-smoothstep(.012,.036,abs(u.x-.083*u.y*u.y));
   float leaf=abs(u.x*.92-.033);
   float arc=sin(31.*(u.y+.433*sqrt(leaf+.009)+leaf*.13));
   float stamp=1.-smoothstep(.682,.83,length(u*vec2(1.14,1.))+.075*arc);
   float milk=stamp*max(stem,smoothstep(-.08,.42,arc+foam));
   c=mix(vec3(.56,.285,.105)+foam,vec3(1.,.896,.714),milk);
   c=mix(c,vec3(.763,.496,.228),smoothstep(.76,.929,r));
   c*=1.-.66*smoothstep(.942,.994,r);
 }
`
export function coffee(B, x, y, z, flip) {
  B.tube(x, y, z, 0.066, 0.012, porcelain, 0, 20, 0.112)
  B.tube(x, y + 0.012, z, 0.112, 0.009, 0xd4c8ad, 0, 20, 0.114)
  B.tube(x, y + 0.021, z, 0.109, 0.002, porcelain, 0, 20, 0.11)
  B.tube(x, y + 0.023, z, 0.041, 0.027, porcelain, 0, 18, 0.059)
  B.tube(x, y + 0.05, z, 0.059, 0.062, porcelain, 0, 18, 0.063)
  B.tube(x, y + 0.112, z, 0.064, 0.004, 0xfff4d8, 0, 18, 0.062)
  const f = 0.057
  const p = (u, v) => [x + u * f, y + 0.119, z - v * f]
  B.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), 0xdd9a5f, 69)
  for (let j = 0; j < 10; j++) {
    const point = (i) => [
      x + 0.057 * flip + 0.041 * flip * Math.sin(i * Math.PI * 0.1),
      y + 0.076 + 0.027 * Math.cos(i * Math.PI * 0.1),
      z,
    ]
    B.beam(point(j), point(j + 1), 0.009, porcelain)
  }
  B.beam([x + 0.039, y + 0.026, z + 0.074], [x - 0.109, y + 0.035, z + 0.066], 0.009, chrome)
  B.tube(x + 0.042, y + 0.027, z + 0.076, 0.014, 0.004, chrome, 0, 8)
}
export const cups = []
for (let s of sides) {
  cups.push([s > 0 ? 1.867 : -1.046, 1.2, -1.741, s])
  for (let j = -1; j <= 1; j++) {
    const x = s * 7.39,
      z = 0.81 + j * 2.47
    cups.push([x - s * 0.378, 0.834, z + (j === 1 ? 0.28 : -0.128), s])
    if ((s > 0 && j === 0) || (s < 0 && j !== 1)) cups.push([x + s * 0.361, 0.834, z + 0.144, -s])
  }
}
export function crockery(B, shop) {
  B.origin(shop.x, shop.floor, shop.z)
  for (const cup of cups) coffee(B, ...cup)
  for (const u of stools) {
    B.tube(u, 0.057, -0.834, 0.201, 0.034, iron, 0, 14)
    B.tube(u, 0.092, -0.834, 0.047, 0.609, chrome, 0, 10)
    B.tube(u, 0.303, -0.834, 0.152, 0.016, iron, 0, 12)
    B.tube(u, 0.702, -0.834, 0.207, 0.053, copper, 0, 19, 0.22)
    B.tube(u, 0.754, -0.834, 0.229, 0.054, shop.index ? 0x773f31 : 0x295659, 13, 19)
    B.tube(u, 0.807, -0.834, 0.224, 0.021, shop.index ? 0x865443 : 0x2c5e5b, 13, 19, 0.208)
    B.block(u, 0.431, -0.834, 0.43, 0.824, 0.43)
  }
  for (let side of sides) {
    const rnd = rng(12319 + side + shop.index)
    // A mixture of swirled buns and almond cakes on raised walnut trays.
    for (let j = 0; j < 12; j++) {
      const x = side * 3.96 + ((j % 4) - 1.5) * 0.449,
        z = -2.22 + (Math.floor(j / 4) - 1) * 0.316
      const r = 0.099 + 0.026 * rnd(),
        bake = side < 0 ? 0xb05421 : 0xd08836
      B.tube(x, 1.29, z, r * 0.881, 0.083, bake, 0, 11, r)
      B.tube(x, 1.373, z, r, 0.046, 0xd89c47, 0, 11, r * 0.63)
      if (side > 0) {
        const point = (k) => {
          const a = k * 0.617,
            f = k / 24
          return [x + 0.841 * r * f * Math.sin(a), 1.43 - 0.036 * f * f, z + 0.874 * r * f * Math.cos(a)]
        }
        for (let k = 0; k < 24; k++) B.beam(point(k), point(k + 1), 0.013, 0x7e3918)
      } else {
        for (let k = 0; k < 9; k++) {
          const a = k * 2.391
          B.tube(
            x + (0.067 * Math.sin(a) * k) / 9,
            1.422,
            z + (0.067 * Math.cos(a) * k) / 9,
            0.011,
            0.005,
            0xeed8a2,
            0,
            6,
          )
        }
      }
    }
    // Small price tags standing along the edge of the display.
    for (let j = 0; j < 2; j++) {
      let x = side * 3.96 - 0.461 + 0.922 * j
      B.box(x, 1.283, -1.608, 0.292, 0.151, 0.018, porcelain)
      B.box(x, 1.283, -1.597, 0.281, 0.139, 0.014, iron)
      B.box(x, 1.319, -1.588, 0.177, 0.008, 0.004, porcelain)
      for (let k = 0; k < 3; k++)
        B.box(x + 0.019 * k, 1.269 - 0.015 * k, -1.588, 0.119 + 0.039 * k, 0.006, 0.004, copper)
    }
    for (let j = -1; j <= 1; j++) {
      const x = side * 7.388,
        z = 0.81 + 2.47 * j
      B.tube(x, 0.837, z + 0.437, 0.067, 0.111, iron, 0, 11, 0.081)
      for (let k = 0; k < 7; k++) {
        B.box(
          x + (rnd() - 0.5) * 0.096,
          0.955 + 0.038 * rnd(),
          z + 0.437 + (rnd() - 0.5) * 0.095,
          0.023 + 0.017 * rnd(),
          0.109,
          0.014,
          k % 3 === 0 ? 0xc67f43 : porcelain,
        )
      }
      B.box(x - 0.061 * side, 0.838, z + 0.036, 0.226, 0.009, 0.295, 0xefe7cb)
      B.beam([x + 0.068, 0.854, z + 0.041], [x + 0.077, 0.854, z - 0.137], 0.012, chrome)
    }
    B.box(-1.84 + side * 0.548, 1.553, -1.939, 0.08, 0.44, 0.096, chrome)
    for (let j = 0; j < 3; j++)
      B.box(-1.84 + side * 0.212, 1.333 + j * 0.093, -1.943, 0.237, 0.044, 0.051, iron)
    B.box(-1.84 + side * 0.268, 1.693, -1.938, 0.181, 0.049, 0.051, 0xd09f6f, 7)
  }
  for (let j = 0; j < 7; j++) {
    let u = -3.216 + j * 0.451
    B.box(u, 2.56, -4.725, 0.259, 0.482, 0.206, j % 2 === 0 ? 0x947044 : 0x345457)
    B.box(u, 2.587, -4.612, 0.156, 0.102, 0.027, porcelain)
    B.box(u, 2.796, -4.725, 0.286, 0.028, 0.191, iron)
  }
  for (let side of sides) {
    B.tube(side * 3.08, 2.786, -1.951, 0.289, 0.294, 0x384842, 0, 15, 0.116)
    B.tube(side * 3.08, 2.737, -1.951, 0.243, 0.058, 0xffd6a9, 7, 15)
    B.tube(side * 3.08, 3.084, -1.951, 0.014, 1.96, iron, 0, 6)
  }
}
