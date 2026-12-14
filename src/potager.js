import { sunheads } from './nectar.js'
import { ground, homeZ, rng } from './land.js'

const tau = 2 * Math.PI
const sunYellow = 0xf0aa11,
  dark = 0x45301c,
  leaf = 0x497129,
  green = 0x738134,
  pale = 0x96a153
const boards = 0x976239,
  oak = 0xc28f61,
  sides = [-1, 1]

function vein(B, p, q, r, s, col, u0, v0, u1, v1, shade) {
  B.quad(p, q, r, s, col, 78, 1, 1, shade)
  const i = B.st.length - 8
  const coords = [u0, v0, u1, v0, u1, v1, u0, v1]
  for (let j = 0; j < 8; j++) B.st[i + j] = coords[j]
}

// Bending a leaf into two creased half-blades makes it catch light
// even when viewed from directly above.
function blade(B, x, y, z, angle, l, w, rise, col, curve = 0.0, cupped = 0.0) {
  const s = Math.sin(angle),
    c = Math.cos(angle)
  function point(t, k) {
    const arc = Math.sin(t * Math.PI)
    const reach = l * t
    const wing = Math.pow(Math.max(0, arc), 0.739) * w * k
    return [
      x + c * reach + s * wing,
      y + rise * t + curve * arc + cupped * Math.abs(k) * arc + 0.018 * wing * Math.sin(t * 19 + angle),
      z + s * reach - c * wing,
    ]
  }
  for (let j = 0; j < 4; j++) {
    const a = j * 0.25,
      b = a + 0.25
    for (let i of [-1, 0]) {
      vein(
        B,
        point(a, i),
        point(b, i),
        point(b, i + 1),
        point(a, i + 1),
        col,
        a,
        0.5 + i * 0.5,
        b,
        0.5 + (i + 1) * 0.5,
        i ? 0.882 : 1.032,
      )
    }
  }
}

function sunflower(B, x, z, h, a, seed, type) {
  const stem = 0x7c8339,
    base = 0.089
  const upper = [x + 0.079 * Math.sin(a), h, z + 0.136]
  B.beam([x, base, z], [x, h * 0.68, z + 0.06], 0.025, stem)
  B.beam([x, h * 0.68, z + 0.06], upper, 0.021, stem)
  for (let j = 0; j < 12; j++) {
    const t = 0.25 + j * 0.057,
      theta = seed + j * 2.399
    const scale = 0.201 + 0.117 * Math.sin(t * 3.14)
    blade(
      B,
      x + 0.079 * Math.sin(a) * Math.max(0, (t - 0.68) * 3.1),
      t * h,
      z + 0.127 * t * t,
      theta,
      scale,
      (0.083 * scale) / 0.312,
      0.016 - 0.122 * Math.sin(j),
      j % 3 ? leaf : green,
      0.081,
      -0.034,
    )
  }
  const s = Math.sin(a),
    c = Math.cos(a)
  const tilt = 0.241 * Math.cos(seed) + 0.133
  const face = (u, v, w) => {
    const yy = v * Math.cos(tilt) + w * Math.sin(tilt)
    const zz = w * Math.cos(tilt) - v * Math.sin(tilt)
    return [upper[0] + c * u + s * zz, h + yy, upper[2] + c * zz - s * u]
  }
  if (type !== undefined) {
    const [x, y, z] = B.point(...face(0, 0, 0.084))
    sunheads.push({ x, y, z, a, tilt, type })
  }
  const rosette = (t, r, w) => face(Math.sin(t) * r, Math.cos(t) * r, w)
  const scale = 0.076 + 0.014 * Math.sin(seed * 5.11)
  for (let j = 0; j < 36; j++) {
    const th = (tau * j) / 36,
      t = th + tau / 36
    const off = j % 2 ? 0.0 : 0.008
    const extent = scale * (2.004 + 0.151 * Math.sin(j * 1.418 + seed))
    const shade = j % 3 ? sunYellow : 0xf6c217
    const edge = (u, f) =>
      rosette(
        th + (u * 0.108 - f * 0.069),
        scale * 0.781 + f * (extent - scale * 0.781),
        0.019 + 0.031 * Math.sin(f * 3.41) + off + u * 0.016,
      )
    const tip = rosette(th - 0.047, extent, 0.019 + 0.037 * Math.sin(j))
    B.quad(edge(-1, 0), edge(1, 0), edge(1, 0.417), edge(-1, 0.417), shade)
    B.quad(edge(-1, 0.417), edge(1, 0.417), tip, tip, shade, 0, 1, 1, 1.064)
    const disk = (theta, r, w) => face(Math.sin(theta) * r * scale, Math.cos(theta) * r * scale, w)
    B.quad(disk(th, 1, 0.051), disk(t, 1, 0.051), disk(t, 1, -0.016), disk(th, 1, -0.016), stem)
    B.quad(disk(th, 1, -0.016), disk(t, 1, -0.016), face(0, 0, -0.043), face(0, 0, -0.043), leaf)
    B.quad(disk(th, 1, 0.051), disk(t, 1, 0.051), face(0, 0, 0.076), face(0, 0, 0.076), dark, 80)
    const n = B.st.length
    const st = [Math.sin(th), Math.cos(th), Math.sin(t), Math.cos(t), 0, 0, 0, 0]
    for (let k = 0; k < 8; k++) B.st[n - 8 + k] = st[k]
  }
}

function tomato(B, x, y, z, r, col) {
  const q = (a, b) => [
    x + Math.cos(b) * Math.cos(a) * r,
    y + 0.875 * Math.sin(b) * r,
    z + Math.cos(b) * Math.sin(a) * r,
  ]
  for (let i = 0; i < 9; i++) {
    const a = (tau * i) / 9,
      b = (tau * (i + 1)) / 9
    for (let j = 0; j < 6; j++) {
      const lo = ((j - 3) * tau) / 12,
        hi = lo + tau / 12
      B.quad(q(a, lo), q(b, lo), q(b, hi), q(a, hi), col, 79, 0.036, 0.03, 0.58 + j * 0.089)
    }
  }
  for (let j = 0; j < 5; j++) {
    const p = q(j * tau * 0.2, 1.054)
    B.quad(q(j * tau * 0.2 + 0.91, 1.363), [x, y + r * 1.024, z], q(j * tau * 0.2 - 0.91, 1.363), p, leaf)
  }
}

function vine(B, x, z, rand) {
  let h = 1.184 + rand() * 0.373
  B.tube(x, 0.204, z, 0.018, h, oak, 1, 7)
  B.tube(x + 0.051, 0.16, z + 0.036, 0.013, h, green, 0, 7, 0.008)
  const stage = rand()
  for (let j = 0; j < 12; j++) {
    const theta = stage + j * 2.412
    const a = Math.sin(theta),
      b = Math.cos(theta)
    const dx = 0.179 * b,
      dz = 0.179 * a
    const y = 0.382 + j * h * 0.074
    const sx = x + 0.051,
      sz = z + 0.036
    B.beam([sx, y, sz], [sx + dx, y + 0.086, sz + dz], 0.008, green)
    blade(B, sx + dx, y + 0.086, sz + dz, theta, 0.141, 0.047, -0.064, leaf, 0.048, -0.009)
    for (let side of sides) {
      blade(
        B,
        sx + 0.54 * dx,
        y + 0.043,
        sz + 0.54 * dz,
        theta + 1.02 * side,
        0.169,
        0.047,
        -0.037,
        green,
        0.069,
        -0.016,
      )
    }
    if (j % 4 !== 1 || j > 9) continue
    const position = [sx + dx, y + 0.052, sz + dz]
    B.beam([sx + 0.74 * dx, y + 0.065, sz + 0.74 * dz], position, 0.007, green)
    for (let i = 0; i < 3; i++) {
      const s = i * 2.1
      const tx = position[0] + 0.06 * Math.cos(s),
        tz = position[2] + 0.06 * Math.sin(s)
      B.beam(position, [tx, y - 0.004, tz], 0.006, leaf)
      const col = j > 8 && rand() > 0.36 ? 0xa2a938 : rand() > 0.71 ? 0xda7126 : 0xcc351f
      tomato(B, tx, y - 0.046, tz, 0.044 + 0.013 * rand(), col)
    }
  }
  for (let j = 0; j < 3; j++) B.tube(x + 0.024, 0.436 + j * 0.323, z + 0.017, 0.057, 0.011, 0xd4b983, 0, 9)
}
function greens(B, x, z, rand) {
  const seed = rand() * tau
  for (let i = 0; i < 18; i++) {
    const a = i * 2.401 + seed
    const t = i / 18,
      h = 0.113 + 0.096 * rand()
    const length = 0.281 - 0.242 * t
    blade(
      B,
      x,
      0.182 + t * 0.053,
      z,
      a,
      length,
      0.089 - 0.05 * t,
      h * 0.43 + 0.191 * t,
      i % 2 ? pale : 0x628133,
      0.098,
      0.064,
    )
  }
}
export function kitchenGarden(B) {
  sunheads.length = 0
  const faucetX = 38.25,
    faucetZ = homeZ - 40.741
  B.origin(faucetX, ground(faucetX, faucetZ), faucetZ)
  B.box(0, 0.378, 0, 0.117, 1.373, 0.156, boards, 1)
  B.box(0, 1.081, 0, 0.134, 0.048, 0.179, 0x747776, 14)
  B.block(0, 0.473, 0, 0.336, 1.316, 0.411)
  B.box(0.143, 0.851, 0, 0.293, 0.051, 0.108, 0x505755, 14)
  B.box(0.298, 0.899, 0, 0.049, 0.147, 0.117, 0x747776, 14)
  B.tube(0.015, -0.067, 0.142, 0.026, 0.538, 0x896446, 14, 10)
  B.beam([0.015, 0.481, 0.146], [0.014, 0.476, 0.334], 0.062, 0x9c723e, 14)
  B.tube(0.014, 0.419, 0.317, 0.036, 0.067, 0xc58d56, 14, 9)
  B.tube(0.015, 0.492, 0.269, 0.013, 0.078, 0xb9975c, 14, 9)
  B.box(0.021, 0.568, 0.269, 0.127, 0.02, 0.028, 0x883729)
  const rand = rng(71724)
  for (let row = 0; row < 3; row++) {
    const x = 41.172 + row * 2.471,
      z = homeZ - 42.087
    B.origin(x, ground(x, z), z)
    B.block(0, 0.162, 0, 1.326, 0.324, 4.27)
    B.box(0, -0.148, 0, 1.288, 0.716, 4.112, dark, 81)
    for (let i of sides) {
      B.box(0, 0.077, 2.094 * i, 1.34, 0.394, 0.076, boards, 1)
      B.box(0.658 * i, 0.077, 0, 0.077, 0.394, 4.16, boards, 1)
      for (let k = -1; k <= 1; k++) {
        B.box(0.721 * i, 0.056, 2.044 * k, 0.089, 0.51, 0.107, oak, 1)
        B.box(0.77 * i, 0.152, 2.044 * k, 0.021, 0.023, 0.024, 0x62615a)
      }
    }
    if (row === 0) {
      for (let s of sides)
        for (let i = 0; i < 7; i++) {
          greens(B, s * 0.313, -1.751 + i * 0.567 + rand() * 0.041, rand)
        }
    } else if (row === 1) {
      for (let i = 0; i < 6; i++) vine(B, i % 2 ? 0.25 : -0.25, -1.773 + i * 0.693, rand)
    } else {
      for (let j = 0; j < 8; j++)
        sunflower(
          B,
          j % 2 ? 0.288 : -0.331,
          1.83 - j * 0.518,
          1.745 + rand() * 0.551,
          rand() * 0.74 - 1.002,
          rand() * 9.21,
          j === 1 ? 0 : j === 6 ? 2 : undefined,
        )
    }
  }
  B.origin(0, 0, 0)
}

export const vegetableSurface = `
 if(m==78.){
    float len=abs(st.y-.5);
    float veins=fract(10.*st.x-2.961*len+.86*len*len);
    float mainVein=1.-smoothstep(.0,.038,len);
    float rib=(1.-smoothstep(.0,.126,abs(veins-.5)))*(1.-smoothstep(.18,.49,len));
    float light=noise(st*46.);
    float edge=smoothstep(.29,.5,len);
    float fade=1.-smoothstep(3.,12.,length(vPos));
    c*=.694+.312*st.x+.174*light-.184*edge;
    c+=vec3(.193,.211,.062)*(.43*rib+.817*mainVein)*fade;
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    c*=.709+.353*abs(dot(n,sun));
 }
 if(m==79.){
    float higher=pow(max(.0,dot(normalize(-vPos),sun)),5.);
    vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
    float spec=pow(max(.0,dot(reflect(normalize(vPos),n),sun)),17.);
    c*=.751+.437*dot(n,sun)+.118*higher;
    c+=vec3(.27,.221,.163)*spec;
 }
 if(m==80.){
    float seed=length(st);
    vec2 polar=vec2(atan(st.y,st.x)*3.024,seed*10.);
    float kernel=sin(polar.x+polar.y*3.751)*cos(polar.y*4.541-polar.x);
    c=mix(c,vec3(.566,.313,.048),smoothstep(.594,1.018,seed));
    c*=.84+.534*kernel+.31*noise(st*27.);
 }
 if(m==81.){
    vec2 grain=st*9.204;
    float rind=noise(grain*.291)+noise(grain*2.35)*.348+noise(grain*7.11)*.179;
    c*=.434+1.126*rind;
 }
`
