import { homeZ, ground, clamp } from './land.js'

export const windmill = {
  x: 24.294,
  z: homeZ - 64.487,
  hub: 11.746,
  angle: -0.389,
  radius: 2.683,
  axle: 1.257,
}
const dark = 0x423f3b,
  zinc = 0x868781,
  beige = 0xcebf95,
  steel = 0x868a86,
  rust = 0x8c4534,
  oxide = 0x764a33,
  ivory = 0xe4dcc9,
  brown = 0x855a36,
  slate = 0x445055,
  paint = 0x993527,
  black = 0x282522,
  metal = 75
const signs = [-1, 1],
  tau = 2 * Math.PI
const baseWidth = 1.458,
  collar = 9.994
function radius(y) {
  return baseWidth - (baseWidth - 0.254) * clamp(y / collar)
}
const corner = (i, j, t) => [i * radius(t), t, j * radius(t)]
const tie = (B, a, b, k, c) => B.beam(a, b, k, c, metal)

function frame(B) {
  const brace = [0.469, 3.229, 5.569, 7.387, 8.824, collar]
  for (let i of signs)
    for (let j of signs) {
      let a = corner(i, j, 0),
        b = corner(i, j, collar)
      B.box(a[0], -0.015, a[2], 0.452, 0.747, 0.452, 0x898377, 14)
      B.box(a[0], 0.331, a[2], 0.356, 0.085, 0.356, dark, metal)
      tie(B, a, b, 0.129, slate)
      for (let k = 0; k < brace.length; k++) {
        const y = brace[k],
          start = corner(i, j, y)
        const end = corner(-j, i, y)
        tie(B, start, end, k === 0 ? 0.087 : 0.063, k % 2 ? zinc : dark)
        B.box(...start, 0.177, 0.216, 0.177, oxide, metal)
        const r = radius(y)
        B.box(i * r, y, j * (r + 0.093), 0.065, 0.067, 0.027, zinc, metal)
        if (k + 1 < brace.length) {
          tie(B, start, corner(-j, i, brace[k + 1]), 0.038, zinc)
          tie(B, end, corner(i, j, brace[k + 1]), 0.034, dark)
        }
      }
    }
  for (let k of signs) B.box(0.327 * k, 9.481, 0, 0.085, 0.113, 1.857, dark, metal)
  for (let k = -4; k <= 4; k++) B.box(0, 9.56, 0.193 * k, 1.886, 0.079, 0.18, brown, 1)
  B.box(0.966, 9.51, 0, 0.052, 0.26, 1.87, zinc, metal)
  // The rung rails follow the tower's taper.
  for (let s of signs)
    tie(
      B,
      [s * 0.253, 0.261, -radius(0.261) - 0.111],
      [s * 0.253, 9.14, -radius(9.14) - 0.111],
      0.037,
      dark,
    )
  for (let i = 0; i < 28; i++) {
    const y = 0.426 + i * 0.316
    B.box(0, y, -radius(y) - 0.111, 0.529, 0.037, 0.047, i % 2 ? zinc : oxide, metal)
  }
  // Keep the drive clear while treating the sloping truss as a solid unit.
  B.block(0, 4.821, 0, 2.927, 10.416, 3.089)
}
function vane(B) {
  const y = windmill.hub
  B.tube(0, 9.583, 0, 0.208, 1.923, dark, metal, 11, 0.151)
  for (let i = 0; i < 4; i++) B.tube(0, 10.51 + i * 0.218, 0, 0.194, 0.079, oxide, metal, 13)
  B.box(0, y, 0, 0.592, 0.649, 0.927, paint, metal)
  B.box(0, y + 0.306, 0, 0.662, 0.089, 0.935, rust, metal)
  B.beam([0, y, 0.058], [0, y, 1.302], 0.174, black, metal)
  for (let i of signs) {
    tie(B, [i * 0.145, y + 0.229, -0.249], [0.001, y + 0.434, -4.032], 0.046, dark)
    tie(B, [i * 0.167, y - 0.205, -0.184], [0, y - 0.324, -3.953], 0.042, dark)
  }
  const q = (t, v) => [
    0.016,
    y + 0.074 + t * 0.11 + v * (0.308 + t * 0.728),
    -2.04 - 1.99 * t - v * 0.183 * t,
  ]
  const stripes = [0, 0.143, 0.183, 0.764, 0.803, 0.9, 1]
  for (let i = 1; i < stripes.length; i++) {
    const a = stripes[i - 1],
      b = stripes[i]
    const c = [ivory, rust, ivory, paint, ivory, rust][i - 1]
    B.quad(q(a, -1), q(b, -1), q(b, 1), q(a, 1), c, metal, 2, 1.36)
  }
  for (let i of signs) tie(B, q(0, i), q(1, i), 0.043, oxide)
  tie(B, q(1, -1), q(1, 1), 0.059, paint)
}
function spout(B) {
  // Hand pump, galvanized supply line and oval washing tank.
  const iron = 0x425e51
  B.tube(0, 0.149, 0, 0.302, 0.371, slate, metal, 12, 0.193)
  B.tube(0, 0.513, 0, 0.127, 0.917, iron, metal, 16)
  for (let i of [0.524, 0.882, 1.297, 1.414]) B.tube(0, i, 0, 0.163, 0.067, zinc, metal, 14)
  B.beam([0, 1.178, 0], [1.962, 1.178, 0], 0.099, iron, metal)
  B.beam([1.962, 1.229, 0], [1.962, 0.984, 0], 0.11, iron, metal)
  B.tube(1.962, 0.969, 0, 0.079, 0.033, dark, metal, 15)
  const x = 2.276,
    z = -0.014
  B.block(x, 0.315, z, 1.297, 0.941, 2.684)
  const p = (a, h, w) => [x + Math.cos(a) * w, h, z + Math.sin(a) * w * 1.99]
  for (let j = 0; j < 50; j++) {
    const a = (j * tau) / 50,
      b = ((j + 1) * tau) / 50
    B.quad(
      p(a, -0.186, 0.543),
      p(b, -0.186, 0.543),
      p(b, 0.742, 0.664),
      p(a, 0.742, 0.664),
      steel,
      metal,
      0.14,
      1,
      0.74 + 0.361 * Math.cos(a + 0.391),
    )
    for (let h of [0.074, 0.224, 0.386, 0.551, 0.711]) {
      const w = 0.543 + 0.13 * (h + 0.186)
      B.quad(
        p(a, h, w + 0.007),
        p(b, h, w + 0.007),
        p(b, h + 0.036, w + 0.013),
        p(a, h + 0.036, w + 0.013),
        h < 0.68 ? slate : dark,
        metal,
        0.158,
        0.04,
        0.772 + 0.255 * Math.cos(a + 0.274),
      )
    }
    B.quad(
      p(a, 0.743, 0.679),
      p(b, 0.743, 0.679),
      p(b, 0.743, 0.628),
      p(a, 0.743, 0.628),
      zinc,
      metal,
      0.191,
      0.068,
    )
  }
  // Local metres measured from the mouth of the pipe are used for
  // concentric wave fronts, so the rung spacing is stable in motion.
  const level = 0.626
  for (let j = 0; j < 50; j++) {
    const a = (j * tau) / 50,
      b = ((j + 1) * tau) / 50,
      k = B.p.length / 3
    for (let v of [p(a, level, 0.652), p(b, level, 0.652), [x, level, z]]) {
      B.p.push(...B.point(...v))
      B.c.push(0.211, 0.343, 0.321, 76)
      B.st.push(v[0] - 1.962, v[2])
    }
    B.i.push(k, k + 1, k + 2)
  }
  B.tube(1.962, 0.612, 0, 0.021, 0.385, 0x9db8b2, 77, 7, 0.033)
}
export function pumpHouse(B) {
  const { x, z, angle } = windmill
  const y = ground(x, z)
  B.origin(x, y, z)
  frame(B)
  spout(B)
  B.origin(x, y, z, angle)
  vane(B)
  B.origin(0, 0, 0)
}

export function impeller(B) {
  // Cupped vanes on two steel rings. The leading edge leans into the wind.
  const to = (a, r, z) => [Math.cos(a) * r, Math.sin(a) * r, z]
  const span = windmill.radius
  const n = 18
  for (let i = 0; i < n; i++) {
    const a = (i * tau) / n
    const off = (u, v) => {
      const t = a + (v - 0.54) * (0.229 + u * 0.032) + 0.087 * u
      const h = 0.091 - 0.162 * v - 0.057 * u + 0.061 * Math.sin(v * Math.PI)
      return to(t, 0.972 + (span - 0.972) * u, h)
    }
    if (i % 3 === 0)
      for (let s of signs) tie(B, to(a, 0.185, -0.369), to(a + s * 0.503, 2.464, -0.187), 0.036, slate)
    tie(B, to(a, 0.176, 0.019), to(a, 1.142, -0.112), 0.039, dark)
    for (let b = 0; b < 4; b++) {
      let d = b / 4,
        e = (b + 1) / 4
      for (let [r, f, col] of [
        [0, 0.854, i % 2 ? 0xafb0a8 : 0xb9bcb3],
        [0.854, 0.9, ivory],
        [0.9, 1, paint],
      ]) {
        B.quad(off(r, d), off(f, d), off(f, e), off(r, e), col, metal, 1.48, 0.48, 1.061 - 0.089 * b)
      }
    }
    for (let t of [1.196, 2.438]) {
      for (let j = 0; j < 3; j++) {
        const b = a + (j * tau) / (3 * n)
        tie(B, to(b, t, -0.134), to(b + tau / (3 * n), t, -0.134), 0.032, dark)
      }
    }
    tie(B, to(a, 2.437, -0.13), to(a, 2.437, 0.07), 0.037, oxide)
  }
  function hub(r, l, depth, col) {
    for (let j = 0; j < 30; j++) {
      const a = (j * tau) / 30,
        b = ((j + 1) * tau) / 30
      B.quad(
        to(a, r, depth),
        to(b, r, depth),
        to(b, r, l),
        to(a, r, l),
        col,
        metal,
        0.326,
        0.353,
        0.753 + 0.258 * Math.sin(a),
      )
      B.quad(to(b, r, l), to(a, r, l), [0, 0, l], [0, 0, l], col, metal)
    }
  }
  hub(0.256, 0.162, -0.392, dark)
  hub(0.347, 0.264, 0.157, paint)
  hub(0.178, 0.372, 0.269, beige)
  hub(0.083, 0.424, 0.364, rust)
  for (let i = 0; i < 6; i++) {
    const a = (tau * (i + 0.5)) / 6
    B.box(...to(a, 0.255, 0.263), 0.058, 0.058, 0.046, ivory, metal)
  }
  return B.build()
}
export function piston(B) {
  B.tube(0, 1.144, 0, 0.032, 9.923, beige, metal, 8)
  for (let t of [1.761, 2.181, 8.692]) B.tube(0, t, 0, 0.069, 0.107, slate, metal, 9)
  return B.build()
}
export const pumpSurface = `
 if(m==75.){
    float sand=noise(st*13.1);
    float score=noise(st*vec2(21.,4.35))*.667+.333*noise(st*38.2);
    c*=.931+.173*sand;
    float oxide=1.-smoothstep(.14,.277,score);
    c=mix(c,vec3(.337,.174,.091),oxide*.56);
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    float peak=pow(max(.0001,dot(reflect(normalize(vPos),n),sun)),22.);
    c+=vec3(.49,.466,.437)*peak*(1.-oxide)*(.73+.57*sand);
 }
 if(m==76.){
    float r=length(st);
    float phase=clock*2.9;
    float d=length((st-vec2(.314,-.014))*vec2(1.,.502));
    float noise0=noise(st*13.+phase*.577);
    float pulse=cos(r*51.-phase*9.+noise0*2.19);
    vec3 n=normalize(vec3(.074*noise0,1.,.048*noise(st*28.-phase)));
    n.xz+=.181*pulse*st/(r+.019)*exp(-2.3*r);
    vec3 ray=reflect(normalize(vPos),n);
    c=mix(vec3(.127,.231,.196),vec3(.472,.659,.719),.38+.34*ray.y+.15*pulse);
    c+=vec3(.66,.86,.94)*(.7+noise0)*exp(-r*21.);
    c+=.72*pow(max(.0,dot(ray,sun)),48.);
    c*=.49+.51*smoothstep(.0,.139,.661-d);
 }
 if(m==77.){
    float wash=noise(vec2(st.x*128.,st.y*14.+clock*8.2));
    c=vec3(.789,.857,.803)*(.69+.52*wash);
 }
`
