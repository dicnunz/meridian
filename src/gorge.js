import { rng, hash, clamp, ground, smooth, mix } from './land.js'
import { falls, stones, brook, breadth, trail, crossing, sourceLevel } from './ravine.js'
import { footpath } from './trail.js'
import { Batch, solid } from './objects.js'
import { geo, mesh, shader } from './render.js'
import * as T from 'three'
const { sin, cos, abs, sqrt, max, min, hypot } = Math
const green = 0x364537,
  iron = 0x393832,
  cedar = 0x885437,
  patina = 0x657563,
  brass = 0xbb8c45

function footbridge(detail) {
  const B = new Batch()
  B.origin(falls.x, 0, falls.z + falls.bridge)
  const n = detail ? 320 : 20,
    span = falls.span,
    gate = (span * 7) / 8
  const board = [0xa88462, 0x907965, 0x866c54, 0xab9073, 0x8e7254, 0x957257]
  for (let i = 0; i < n; i++) {
    const gap = detail ? 0.005 : 0,
      width = (span * 2) / n
    const left = -span + i * width + gap,
      right = left + width - 2 * gap
    const y0 = crossing(left),
      y1 = crossing(right)
    const A = [right, y1, -1.681],
      D = [left, y0, -1.681]
    const P = [right, y1, 1.681],
      Q = [left, y0, 1.681]
    const drop = (q) => [q[0], q[1] - 0.122, q[2]]
    const col = detail ? board[Math.floor(hash(i, 14) * board.length)] : 0x95795a
    const w = right - left
    B.quad(A, P, Q, D, col, 52, 3.362, w, 1.1)
    B.quad(drop(D), drop(Q), drop(P), drop(A), col, 52, 3.362, w, 0.55)
    if (!detail) continue
    for (const [a, b, d] of [
      [A, P, 3.362],
      [Q, D, 3.362],
      [P, Q, w],
      [D, A, w],
    ]) {
      B.quad(a, b, drop(b), drop(a), col, 52, d, 0.122, 0.68)
    }
    const m = 0.5 * (left + right)
    for (const s of [-1, 1]) {
      let v = s * 1.411
      B.box(m, crossing(m) + 0.002, v, 0.038, 0.005, 0.038, 0x564434, 14)
    }
  }
  // A catenary with a short, straight return to the anchor block at
  // either end. Every hanger ends at one of the steel crossbeams.
  const suspension = (u) => 9.746 + (5.418 * (Math.cosh(u / 78) - 1)) / (Math.cosh(gate / 78) - 1)
  for (const s of [-1, 1]) {
    const r = s * 1.609
    for (let i = -16; i <= 16; i++) {
      const u = (span * i) / 16,
        y = crossing(u)
      B.box(u, y + 0.486, r, 0.097, 1.395, 0.1, green, 14)
      if (s === 1) {
        B.box(u, y - 0.282, 0, 0.199, 0.215, 3.92, green, 14)
        if (detail) for (const j of [-1, 1]) B.box(u, y - 0.155, 1.79 * j, 0.174, 0.074, 0.267, patina, 14)
      }
      if (abs(i) < 14) {
        const top = suspension(u)
        B.beam([u, y - 0.253, s * 1.816], [u, top, s * 1.816], 0.033, iron, 14)
        if (detail) {
          B.box(u, top, s * 1.816, 0.106, 0.258, 0.16, brass, 14)
          B.box(u, y + 0.059, r, 0.162, 0.174, 0.185, 0x404536, 14)
          for (const h of [0.51, 1.129]) B.box(u, y + h, r, 0.137, 0.084, 0.175, patina, 14)
        }
      }
      if (i % 4 === 0) {
        B.box(u, y + 1.207, r, 0.174, 0.064, 0.164, green, 14)
        B.box(u, y + 1.328, r, 0.113, 0.182, 0.113, 0xffdb97, 5)
        B.box(u, y + 1.464, r, 0.206, 0.068, 0.205, green, 14)
        if (detail) {
          B.tube(u, y + 1.485, r, 0.104, 0.05, brass, 14, 4, 0.02)
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              B.box(u + 0.059 * a, y + 1.33, r + 0.059 * b, 0.015, 0.244, 0.015, green, 14)
        }
      }
      if (i === 16) continue
      const v = u + span / 16,
        z = crossing(v)
      const plait = (a, b, h, d, w, c, m) =>
        B.beam([a, crossing(a) + h, d], [b, crossing(b) + h, d], w, c, m)
      plait(u, v, -0.218, 0.798 * s, 0.264, cedar, 50)
      plait(u, v, 0.061, r, 0.122, 0x605747, 50)
      plait(u, v, 1.123, r, 0.106, 0x96613e, 51)
      if (detail) {
        plait(u, v, -0.164, r, 0.101, 0x4f3522, 51)
        for (let j = 1; j <= 6; j++) plait(u, v, 0.065 + 0.148 * j, r, 0.018, patina, 14)
        for (let j = 1; j <= 4; j++) {
          const t = j * 0.2,
            x = mix(u, v, t),
            h = mix(y, z, t)
          B.box(x, h + 0.546, r, 0.022, 0.988, 0.022, patina, 14)
        }
      } else plait(u, v, 0.571, r, 0.035, patina, 14)
      if (i >= -14 && i < 14) {
        B.beam([u, suspension(u), s * 1.816], [v, suspension(v), s * 1.816], 0.126, iron, 14)
        if (detail)
          B.beam(
            [u, suspension(u) + 0.035, s * 1.816],
            [v, suspension(v) + 0.035, s * 1.816],
            0.08,
            patina,
            14,
          )
      }
    }
  }

  for (const s of [-1, 1]) {
    const x = s * gate,
      y = crossing(gate),
      peak = suspension(gate)
    for (const t of [-1, 1]) {
      const r = t * 1.84
      B.box(x, y - 1.02, r, 1.25, 2.56, 1, 0x888078, 61)
      B.box(x, y + 0.271, r, 1.15, 0.151, 0.93, 0x474940, 14)
      B.box(x, (y + peak + 0.3) * 0.5, r, 0.519, peak + 0.23 - y, 0.378, cedar, 50)
      B.box(x, peak + 0.19, r, 0.825, 0.289, 0.63, green, 14)
      B.beam([x, y + 7.719, r], [x + 2.831 * s, y + 0.225, r], 0.262, cedar, 51)
      B.beam([x, y + 6.44, r], [x - 1.843 * s, y + 1.156, r], 0.209, cedar, 51)
      B.beam([x, peak, r], [x + s * 7.7, y + 0.47, t * 2.52], 0.121, iron, 14)
      B.box(x + s * 7.81, y - 0.46, t * 2.52, 1.48, 2.1, 1.28, 0x635e56, 61)
      B.box(x + s * 7.81, y + 0.62, t * 2.52, 0.8, 0.118, 0.556, patina, 14)
      if (detail) {
        for (const k of [0.37, 1.33, 4.311, 6.58, 8.9]) {
          B.box(x, y + k, r, 0.639, 0.226, 0.498, patina, 14)
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              B.box(x + 0.325 * a, y + k, r + 0.126 * b, 0.029, 0.071, 0.069, brass, 14)
        }
        for (const q of [-1, 1]) B.box(x + 0.179 * q, peak + 0.217, r, 0.075, 0.39, 0.65, patina, 14)
      }
      B.beam([x, y + 3.218, r], [x, y + 4.41, 0.629 * t], 0.262, cedar, 51)
      B.beam([x, y + 4.602, r], [x, y + 7.961, -r], 0.147, green, 14)
    }
    for (const k of [4.355, 4.599, 8.184]) {
      B.box(x, y + k, 0, 0.367, 0.209, 4.47, cedar, 50)
      if (detail) B.box(x, y + k + 0.129, 0, 0.397, 0.045, 4.51, patina, 14)
    }
    B.box(x, y + 3.99, 0, 0.19, 0.47, 2.018, green, 14)
    B.box(x, y + 3.991, 0, 0.201, 0.287, 1.77, 0x9e6b3f, 51)
    for (let j = -3; j <= 3; j++) B.box(x, y + 3.988, 0.196 * j, 0.232, 0.057, 0.086, 0xffdd8d, 5)
    B.box(s * (span + 0.495), crossing(span) - 0.154, 0, 1.075, 0.242, 3.414, 0x8b7861, 61)
  }
  footpath(B, detail)
  return B.build()
}
function install(g, material, limit, far, detail = 139) {
  const ob = mesh(g, material)
  ob.userData.kind = 'gorge'
  ob.layers.enable(1)
  ob.userData.limit = limit
  ob.userData.fastLimit = 496
  if (far) Object.assign(ob.userData, { near: g, far, highNear: detail, fastNear: detail * 0.406 })
  return ob
}

// The scarp undercuts the stream. Thick, fractured bands run through
// several adjoining faces. A separate skirt joins the upper riverbed.
function stonework(detail) {
  const p = [],
    index = [],
    light = []
  const rnd = rng(787834)
  function point(x, y, z, ao = 1, s = 0) {
    light.push(ao, s)
    p.push(x + falls.x, y, z + falls.z)
    return p.length / 3 - 1
  }
  function stitch(a, b, c, d) {
    index.push(a, b, c, a, c, d)
  }
  function crown(x) {
    let original = ground(x + falls.x, falls.z + 6.5)
    const fringe = smooth(8.81, 15.55, abs(x))
    const rock = original + 0.67 + 0.54 * cos(0.666 * x) + 0.39 * cos(x * 1.84)
    return mix(35.97 + 0.135 * cos(2.04 * x), rock, fringe)
  }
  for (const [start, end] of [
    [-110, 47.29],
    [63.56, 101],
  ]) {
    const count = detail ? Math.ceil((end - start) * 3.1) : Math.ceil((end - start) * 0.91)
    const steps = detail ? 17 : 10
    let last = []
    for (let i = 0; i <= count; i++) {
      const u = mix(start, end, i / count)
      const reach = smooth(0, 5.1, min(u - start, end - u))
      const top = crown(u)
      const strand = smooth(9.29, 15.4, abs(u))
      const edge =
        1.129 * sin(u * 0.661) + 0.624 * sin(u * 1.23) + 0.308 * sin(u * 3.13) + 0.229 * sin(u * 4.63)
      const column = []
      const ylist = [0]
      for (let j = 0; j < steps; j++) {
        const pos = u * 0.116 - 0.081 * j
        const w = Math.floor(pos)
        const amount = mix(hash(j, w, 27), hash(j, w + 1, 27), smooth(0, 1, pos - w))
        ylist.push(ylist[j] + 0.31 + 2.398 * (0.56 * amount + 0.44 * hash(j, 12)) ** 2)
      }
      for (let j = 0; j < steps; j++) {
        const section = j / steps
        const tone = 0.789 + 0.396 * hash(j, 41317)
        const grain = mix(
          hash(j, Math.floor(u / 12), 32),
          hash(j, Math.floor(u / 12) + 1, 32),
          smooth(0, 1, u / 12 - Math.floor(u / 12)),
        )
        const fracture = 1.35 * hash(j, 762) - 0.88 + grain * 0.64
        const displacement = hash(j, 198) * 0.32 - 0.16
        for (const [t, dz, brightness] of detail
          ? [
              [0, 0.194, 0.68],
              [0.094, 0.047, 0.89],
              [0.224, -0.161, 1],
              [0.775, -0.178, 1],
              [0.94, 0.019, 0.94],
            ]
          : [
              [0, 0.09, 0.78],
              [0.44, -0.21, 1],
            ]) {
          const k = mix(ylist[j], ylist[j + 1], t) / ylist[steps]
          const drift = 0.427 * sin(u * 0.184 + k * 12.357) + 0.041 * sin(u * 0.681 + k * 13.491)
          const cross =
            u +
            0.781 * sin(6.167 * k + u * 0.136) +
            0.292 * sin(u * 1.372 + k * 13) +
            0.618 * grain +
            0.25 * sin(0.74 * u + 18.5 * k)
          // Nearly vertical cooling joints intersect more oblique beds.
          const cleft = Math.pow(0.5 + 0.5 * sin(cross * 0.964 + sin(0.287 * cross + 5.2 * k)), 16)
          const narrow = Math.pow(0.5 + 0.5 * sin(cross * 2.832 - k * 9.437), 13)
          const dy = 0.496 * sin(0.37 * u) + 0.174 * cos(1.496 * u) + drift + 0.101 * rnd() + displacement
          const y = mix(0.064, top, k) + dy * sin(k * 3.142)
          const wet = 1 - smooth(5.31, 14, y)
          const overhang = smooth(6.4, 13.26, y) * (1 - smooth(27, 40, y))
          const x = u + 0.24 * drift + 0.141 * cleft + 0.104 * rnd()
          let z = -2.62 + edge * 0.589 + 0.928 * cos(u * 0.316 + k * 4.577)
          z += cleft * 0.61 + narrow * 0.31 + fracture + dz * (0.29 + 1.42 * grain) + (rnd() - 0.5) * 0.37
          z +=
            0.93 * sin(0.323 * u + 0.498 * y) +
            0.819 * cos(0.634 * u + 0.247 * y + 3.46 * sin(0.088 * u + k * 3.88))
          z -= overhang * (1.373 + 1.684 * strand + 0.41 * sin(0.17 * u))
          z = mix(z, 0.913 + 0.172 * sin(x * 1.5), smooth(0.627, 0.931, k) * (1 - strand))
          z = max(z, -5.118 + 4.462 * smooth(28, 36, y) - strand * 4.381)
          z = max(z, -3.932 - (1 - wet) * 5.38)
          z = mix(5.65, z, reach)
          const ao =
            mix(0.973, brightness, grain) *
            (1 - cleft * 0.22 - 0.161 * narrow) *
            tone *
            (0.537 + 0.462 * smooth(3.13, 5.69, y))
          column.push(point(x, y, z, ao, 0.5 * sin(section * 33.31) + 0.34 * sin(section * 5.663)))
        }
      }
      const mouth = mix(0.94 + 0.184 * sin(u * 1.5), -2.966 + edge * 0.772, strand)
      for (let l = 0; l < 5; l++) {
        const k = l / 4
        const z = mix(mix(5.93, mouth, reach), 7.6, k)
        const h = mix(top, ground(falls.x + u, falls.z + 7.6) - 0.39, k)
        column.push(point(u, h + 0.226 * sin(u * 2.45 + k * 9), z, 0.934 + 0.144 * rnd(), 0.28))
      }
      if (i) for (let j = 1; j < column.length; j++) stitch(last[j - 1], last[j], column[j], column[j - 1])
      last = column
    }
  }
  // Angular boulders use embedded, tilted polygon sections. Preserve a flat
  // apron on the footpath and a navigable deep channel under the bridge.
  function rock(u, y, v, w, h, d, shade) {
    let count = detail ? 9 : 6
    const a = rnd() * 6.283,
      tx = rnd() - 0.5,
      tz = rnd() - 0.5
    let loop = [],
      prior = []
    const palette = rnd() - 0.5
    for (let i = 0; i < count; i++) {
      let q = a + ((i + 0.48 * rnd()) * 6.283) / count,
        r = 0.698 + 0.398 * rnd()
      loop.push([sin(q) * r, cos(q) * r])
    }
    for (const [k, scale, ao] of detail
      ? [
          [0, 0.81, 0.43],
          [0.21, 1, 0.68],
          [0.68, 0.926, 0.94],
          [0.924, 0.644, 1],
          [1, 0.03, 0.91],
        ]
      : [
          [0, 1, 0.54],
          [0.69, 0.916, 1],
          [1, 0.01, 0.91],
        ]) {
      const row = []
      for (let i = 0; i < count; i++) {
        let [x, z] = loop[i],
          s = scale * (0.93 + 0.147 * rnd())
        row.push(
          point(
            u + w * (s * x + 0.35 * tx * k),
            y + h * (k + 0.197 * s * (tx * x + tz * z) + 0.089 * rnd()),
            v + d * (s * z + 0.57 * tz * k),
            shade * ao,
            palette,
          ),
        )
      }
      if (k > 0)
        for (let i = 0; i < count; i++)
          stitch(prior[i], row[i], row[(i + 1) % count], prior[(i + 1) % count])
      prior = row
    }
    for (let i = 1; i < count - 1; i++) index.push(prior[0], prior[i], prior[i + 1])
  }
  for (const [u, v, t, h, d, value] of stones) {
    const y = ground(u + falls.x, v + falls.z)
    rock(u, max(-1.7, y - 1.041 * t), v, t, h, d, value)
  }
  for (const side of [-1, 1]) {
    for (let j = 0; j < 64; j++) {
      const u = side * (15.48 + rnd() * (side === -1 ? 65 : 24))
      const y = 1.84 + rnd() * 29.18
      let d = 1.03 + rnd() * 2.647
      rock(
        u,
        y,
        y < 7 ? -0.449 : -2.996 - rnd() * 2.127,
        0.959 + rnd() * 3.836,
        1.49 + rnd() * 9.81,
        d,
        0.713 + 0.45 * rnd(),
      )
    }
    for (let i = 0; i < 16; i++) {
      let u = (11.696 + rnd() * 4.482) * side,
        v = rnd() * 9.49
      let t = 0.382 + 2.182 * rnd()
      rock(u, 34 + rnd() * 1.561, v, t, 1.8 + t * (0.569 + rnd()), t, 0.78 + 0.25 * rnd())
    }
    for (let j = 0; j < 62; j++) {
      let v = rnd() * 125 + 1.6
      let u = brook(v) + side * (breadth(v) - 1.93 + rnd() * 3.56)
      let y = ground(u + falls.x, v + falls.z),
        t = 0.351 + 1.956 * rnd() ** 2
      rock(u, max(y - t, sourceLevel(v) - 1.246), v, t, t * 1.398, t * 1.719, 0.711 + 0.27 * rnd())
    }
  }
  for (let j = 0; j < 94; j++) {
    const u = (rnd() - 0.5) * 79,
      v = -10.57 - 0.984 * rnd()
    let t = (0.338 + 1.67 * rnd()) * (0.453 + 0.547 * smooth(9, 16, abs(u)))
    rock(u, 0.02 - t * 0.35, v, t, 1.839 * t, t * 0.89, 0.748 + 0.233 * rnd())
  }
  // Broken stone margins protect both edges of the hillside path.
  for (const s of [-1, 1])
    for (let j = 0; j < 82; j++) {
      let v = rnd() * 76 - 40
      let u = trail(v) + s * (5.204 + rnd() * 7.184)
      let y = ground(u + falls.x, v + falls.z),
        r = 0.516 + 2.163 * rnd()
      if (u < 42.38 || Math.abs(y - ground(falls.x + trail(v), v + falls.z)) < 1.12) continue
      rock(u, y - 1.494 * r, v, r, 2.154 * r, r * (0.846 + 0.973 * rnd()), 0.835 + 0.24 * rnd())
    }
  const g = geo({ position: [p, 3], occlusion: [light, 2] }, index)
  g.computeVertexNormals()
  return g
}

function schist() {
  return shader(
    `
    attribute vec2 occlusion;
    varying vec3 Q,N;
    varying vec2 cavity;
    void main(){
      Q=position-vec3(458.,0.,-25922.);
      N=normal;
      cavity=occlusion;
      project(position);
    }
  `,
    `
    uniform sampler2D soil,roughed;
    varying vec3 Q,N;
    varying vec2 cavity;
    vec3 stone(int id,vec2 q,inout vec3 n,vec3 ax,vec3 ay,float w){
      vec2 tile=vec2(float(id%4),float(3-id/4));
      vec2 uv=(tile+.025+.95*fract(q))*.25;
      vec2 dx=dFdx(q)*.2375,dy=dFdy(q)*.2375;
      vec3 tex=textureGrad(soil,uv,dx,dy).rgb;
      vec3 nn=textureGrad(roughed,uv,dx,dy).rgb*2.-1.;
      n+=w*(ax*nn.x+ay*nn.y);
      return tex*(.71+nn.z*.291);
    }
    void main(){
      vec3 ray=normalize(vPos);
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      n=dot(n,ray)>0.?-n:n;
      vec3 soft=normalize(N+vec3(.00001));
      soft=dot(soft,n)<0.?-soft:soft;
      n=normalize(mix(n,soft,.473));
      vec3 w=pow(abs(n),vec3(3.94));
      w/=max(.001,w.x+w.y+w.z);
      float grain=noise(Q.xy*.64+Q.z*.16);
      float erosion=noise(Q.xz*.183+Q.y*.163);
      vec3 p=Q*.221+vec3(.085*grain,.114*erosion,.177*grain);
      vec3 X=vec3(1,0,0),Y=vec3(0,1,0),Z=vec3(0,0,1);
      vec3 base=stone(10,p.xy,n,X,Y,w.z)*w.z;
      base+=stone(10,p.zy+.128,n,Z,Y,w.x)*w.x;
      base+=stone(11,p.xz*1.53,n,X,Z,w.y)*w.y;
      float moss=smoothstep(.49,.91,.442*erosion+.41*grain+n.y*.26+.13);
      float drip=noise(Q.xy*vec2(2.734,.084));
      float wet=1.-smoothstep(.0,3.064,Q.y+.584*grain);
      float spray=1.-smoothstep(11.7,22.4,abs(Q.x)+3.36*grain-2.*drip);
      wet=max(wet,max(.479*storm,spray*(.63+.34*drip)*(1.-smoothstep(35.,39.4,Q.y))));
      vec2 q=vec2(Q.x+.529*Q.z,Q.y-.651*Q.z);
      vec3 extra=stone(7,q*.366,n,X,Y,.67*moss);
      n=normalize(n);
      float beds=sin(Q.y*3.29+grain*5.24+Q.x*.34);
      float pale=.62+.41*erosion+.16*grain+.133*cavity.y+.056*beds;
      base=base*vec3(1.41,1.361,1.331)*pale;
      extra*=vec3(.82,1.029,.592);
      vec3 c=mix(base,extra,moss*.921);
      c*=mix(vec3(1.),vec3(.448,.569,.61),wet);
      float key=clamp(dot(n,sun),0.,1.);
      float sky=.419+.56*key+.14*n.y;
      float shade=(.619+.558*cavity.x)*(.79+.19*erosion);
      shade*=.89+.11*smoothstep(1.,15.,Q.y);
      float sunbeam=direct(vPos);
      c*=sky*shade;
      vec3 reflected=reflect(ray,n);
      float f=pow(1.-clamp(-dot(ray,n),.0,1.),3.);
      float spec=pow(max(.0,dot(reflected,sun)),68.);
      c+=wet*(.076*f+.36*spec)*vec3(.851,.934,1.);
      c+=vec3(.039,.058,.064)*spray;
      c*=sunbeam;
      c=lit(c);
      float lamp=(1.-day)*exp(-.012*pow(abs(abs(Q.x)-9.),2.));
      c+=lamp*vec3(.046,.126,.127);
      finish(atmos(c,vPos),1.);
    }
  `,
    { mask: 'void main(){}' },
  )
}

export function outcrop() {
  install(footbridge(true), solid(), 1220, footbridge(false), 138)
  install(stonework(true), schist(), 1560, stonework(false), 182)
}
