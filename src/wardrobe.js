import { manus } from './manus.js'
import { meshBytes } from './archive.js'
// Bind the adult street clothes and shoes to the same limb lengths
// used in the walking and seated animations. Vertices carry the two
// strongest influences and a 1/255 weight from the preparation pass.
import * as T from 'three'
const cuts = [4, 6, 7, 5, 1, 3, 2, 0, 2, 6, 4, 1, 3, 5, 0, 1, 5, 7, 2, 1, 3, 2, 4, 6]
const footwear = [2, 3, 1, 0, 0, 3, 0, 1, 0, 3, 2, 2, 1, 0, 1, 0, 0, 3, 0, 1, 1, 3, 2, 1]
const dyes = [
  0x606369, 0x773c43, 0x3371a1, 0x7196af, 0x97b3bc, 0xe4dbc9, 0x335764, 0x827368, 0x8e5140, 0xb99364,
  0x585054, 0x9e6a69, 0x607463, 0x467370, 0x2a6273, 0x73623e, 0x6d787c, 0x994736, 0x586a52, 0x4c806f,
  0x5f7c8f, 0x605a69, 0x495169, 0x35516e,
]
let rack = null
function wardrobe() {
  if (rack) return rack
  let u = meshBytes(wardrobeData)
  let at = 0
  const read = (len, signed = false) => {
    const v = new (signed ? Int16Array : Uint16Array)(u.buffer, at * 2, len)
    at += len
    return v
  }
  rack = Array.from({ length: 84 }, () => {
    const [size, count] = read(2)
    const vertices = read(size * 6, true)
    return { size, vertices, idx: read(count * 3) }
  })
  if (2 * at !== u.length) throw new Error('Invalid clothing format')
  return rack
}
const bind = [
  [0, 0.904, 0],
  [0, 0.904, 0],
  [0, 1.464, 0.022],
  [-0.094, 0.904, 0],
  [-0.094, 0.467, 0],
  [-0.094, 0.037, 0],
  [0.094, 0.904, 0],
  [0.094, 0.467, 0],
  [0.094, 0.037, 0],
  [-0.19, 1.335, 0.008],
  [-0.19, 1.032, 0.008],
  [-0.19, 0.773, 0.008],
  [0.19, 1.335, 0.008],
  [0.19, 1.032, 0.008],
  [0.19, 0.773, 0.008],
]
// In the foot frame, floor level is 8.9 cm below the ankle.
bind[5][1] = bind[8][1] = 0.089

// Keep the forearm of the street wardrobe down to the crease at
// the wrist. Close-up hands can then use the same fine pose library
// as the visitor at the counter. Share this cut across every outfit.
function forearms(part) {
  if (part.cropped) return part.cropped
  const v = part.vertices,
    idx = part.idx
  const indices = [],
    values = [],
    old = new Map()
  const use = (i) => {
    let target = old.get(i)
    if (target === undefined) {
      old.set(i, (target = old.size))
      for (let j = 0; j < 6; j++) values.push(v[6 * i + j])
    }
    indices.push(target)
  }
  const wrist = 0.764 * 20000
  for (let j = 0; j < idx.length; j += 3) {
    const a = idx[j],
      b = idx[j + 1],
      c = idx[j + 2]
    if (Math.min(Math.abs(v[a * 6 + 1]), Math.abs(v[b * 6 + 1]), Math.abs(v[c * 6 + 1])) < wrist) continue
    use(a)
    use(b)
    use(c)
  }
  return (part.cropped = {
    size: old.size,
    vertices: new Int16Array(values),
    idx: new Uint16Array(indices),
  })
}

// As the hips turn, the inner layer tucks beneath the shirt. All
// points on a UV split receive the same ease, even on the far cuts.
function tuck(B, start, type, style, build) {
  if (type !== 15 || style === 5) return
  const hem = [-0.033, -0.008, -0.051, -0.023, -0.057, 0, 0.038, 0.04][style]
  const ft = style === 4 && build ? 1.492 : [3, 7].includes(style) ? 1.314 : build ? 1.057 : 1.017
  const scale = B.level === 2 ? 0.121 : B.level ? 0.131 : 0.168
  const S = T.MathUtils.smoothstep
  for (let i = start; i < B.nodes.length; i++) {
    const k = i * 3
    const y = B.pos[k + 1] - 0.904
    if (y < hem - 0.087 || y > hem + 0.199 || B.nodes[i] >= 9) continue
    const under = B.tint[4 * i + 3] > 15.2
    const gather = S(y, hem - 0.079, hem - 0.003)
    const release = 1 - S(y, hem + 0.034, hem + 0.14)
    const press = under ? -scale * ft * gather : scale * 0.323 * release
    B.pos[k] *= 1 + (under ? 0.89 : 0.602) * press
    B.pos[k + 2] += (B.pos[k + 2] - 0.007) * press
  }
}
// Trousers terminate at an open waistband. Give the abdominal panel
// a short return so the body remains continuous under a lifted hem.
function facing(B, build, trouser) {
  B.joint = 1
  B.shell(
    [
      [-0.056, 0.102, 0.059, 0.002, 0, 0.52],
      [-0.005, build ? 0.13 : 0.135, 0.087, 0.002, 0, 0.578],
      [0.079, build ? 0.126 : 0.131, 0.079, 0.004, 0, 0.776],
      [0.117, 0.112, 0.069, 0.006, 0, 0.7],
      [0.179, 0.09, 0.053, 0.009, 0, 0.6],
    ],
    trouser,
    3,
    B.level === 2 ? 18 : B.level ? 12 : 8,
  )
}
export function outfit(B, id, build, skin, cloth, trouser, pattern) {
  const clothes = wardrobe()
  const index = id % cuts.length
  const style = pattern?.style ?? cuts[index]
  const short = [3, 5, 6, 7].includes(style)
  cloth = pattern?.color || dyes[index] || cloth
  B.garments = []
  const add = (slot, type) => {
    let part = clothes[(2 - B.level) * 28 + (build ? 14 : 0) + slot]
    if (type === 17 && B.level === 2) part = forearms(part)
    const begin = B.pos.length / 3
    const { size, vertices: v, idx } = part
    B.garments.push({ begin, part })
    for (let i = 0; i < size; i++) {
      const k = i * 6,
        mask = v[k + 5]
      B.joint = mask & 15
      const top = v[k + 1] >= 0
      const height = Math.abs(v[k + 1]) * 0.00005
      // Keep the skin inside a full sleeve when the wrist rotates.
      const under =
        type === 17 && !short && B.level === 2 ? 0.406 * T.MathUtils.smoothstep(height, 0.762, 0.787) : 0
      B.vertex(
        T.MathUtils.lerp(v[k] * 0.00005, 0.19 * Math.sign(v[k]), under),
        height,
        T.MathUtils.lerp(v[k + 2] * 0.00005, 0.008, under),
        type === 17 ? skin : type === 16 ? 0xdbc6aa : top ? cloth : trouser,
        type === 15 ? (top ? (pattern?.material ?? (style === 5 ? 15.034 : 15)) : 15.32) : type,
      )
    }
    tuck(B, begin, type, style, build)
    for (const j of idx) B.index.push(begin + j)
  }
  add(style, 15)
  if (style !== 5) facing(B, build, trouser)
  // Measure the shoulder seam in the bind pose. Let the same canvas
  // straps fit a summer shirt, sweater and heavy jacket at each size.
  const cut = clothes[(build ? 14 : 0) + style]
  if (!cut.profile) {
    let shoulder = 0.471,
      front = 0.11,
      back = 0.056
    const v = cut.vertices
    for (let k = 0; k < v.length; k += 6) {
      if ((v[k + 5] & 15) !== 0) continue
      const x = Math.abs(v[k]) * 0.00005
      if (x < 0.107 || x > 0.144) continue
      const y = Math.abs(v[k + 1]) * 0.00005 - bind[0][1]
      const z = v[k + 2] * 0.00005
      if (y > 0.309 && y < 0.421) front = Math.max(front, z)
      if (y > 0.156 && y < 0.39) back = Math.max(back, -z)
      shoulder = Math.max(shoulder, y)
    }
    cut.profile = [Math.min(0.545, shoulder), Math.min(0.16, front), Math.min(0.121, back)]
  }
  B.measurements = cut.profile
  add(8 + footwear[index], 16)
  add(short ? 12 : 13, 17)
  if (B.level === 2) {
    for (let k = 0; k < 2; k++) {
      const side = k * 2 - 1
      B.joint = 10 + k * 3
      B.shell(
        [
          [-0.231, 0.016, 0.021],
          [-0.246, short ? 0.024 : 0.019, short ? 0.033 : 0.026, 0.003, -0.002 * side],
          [-0.257, 0.024, 0.032, 0.001, -0.001 * side],
          [-0.266, 0.022, 0.031, 0.001],
          [-0.275, 0.017, 0.023, 0],
          [-0.282, 0.002, 0.003],
        ],
        skin,
        1.22,
        16,
      )
      B.joint++
      manus(B, side, skin)
    }
  }
  B.joint = 0
}
// Adjacent panels have separate atlas coordinates, but the light should
// still roll across the same shoulder. Weld only for computing normals.
// Keep the ridge at an actual fold or the edge of a lapel.
function stitch(part, normals, start) {
  let { size, vertices: v, idx } = part
  if (!part.normals) {
    const sum = normals.slice(start * 3, (start + size) * 3)
    const values = new Float32Array(sum.length),
      weights = new Uint16Array(size)
    const groups = new Map()
    for (let i = 0; i < size; i++) {
      const k = i * 6,
        key = (v[k] * 65536 + v[k + 1]) * 65536 + v[k + 2]
      let list = groups.get(key)
      if (!list) groups.set(key, [i])
      else list.push(i)
    }
    for (const list of groups.values())
      if (list.length > 1) {
        for (const a of list)
          for (const b of list)
            if (a !== b) {
              let dot = 0
              for (let i = 0; i < 3; i++) dot += sum[a * 3 + i] * sum[b * 3 + i]
              if (dot < 0.27) continue
              weights[a]++
              for (let i = 0; i < 3; i++) values[a * 3 + i] += sum[b * 3 + i]
            }
      }
    for (let i = 0; i < size; i++)
      if (weights[i]) {
        for (let k = i * 3; k < i * 3 + 3; k++) sum[k] = (sum[k] + values[k]) / (1 + weights[i])
      }
    values.fill(0)
    weights.fill(0)
    for (let i = 0; i < idx.length; i++) {
      const a = idx[i],
        b = idx[3 * Math.floor(i / 3) + ((i + 1) % 3)]
      let dot = 0
      for (let k = 0; k < 3; k++) dot += sum[a * 3 + k] * sum[b * 3 + k]
      if (dot < 0.41) continue
      for (let k = 0; k < 3; k++) values[a * 3 + k] += sum[b * 3 + k]
      weights[a]++
    }
    for (let i = 0; i < size; i++) {
      const j = i * 3
      const softness = v[6 * i + 1] > 23500 ? 0.39 : 0.15
      if (weights[i])
        for (let k = 0; k < 3; k++) sum[j + k] += (values[j + k] / weights[i] - sum[j + k]) * softness
      const l = Math.hypot(sum[j], sum[j + 1], sum[j + 2]) || 1
      for (let k = 0; k < 3; k++) sum[j + k] /= l
    }
    part.normals = sum
  }
  normals.set(part.normals, start * 3)
}
export function sew(g, garments) {
  if (!garments) return
  let total = g.attributes.position.count
  if (!g.attributes.uv)
    g.setAttribute('uv', new T.Uint16BufferAttribute(new Uint16Array(total * 2), 2, true))
  const uv = g.attributes.uv.array
  const position = g.attributes.position.array
  const alternate = new Float32Array(total * 4)
  for (const { begin, part } of garments) {
    const { vertices: v, size } = part
    stitch(part, g.attributes.normal.array, begin)
    for (let i = 0; i < size; i++) {
      const k = i * 6,
        meta = v[k + 5],
        j = begin + i
      const a = meta & 15,
        b = (meta >> 4) & 15
      uv[j * 2] = v[k + 3]
      uv[j * 2 + 1] = v[k + 4]
      for (let m = 0; m < 3; m++) {
        alternate[j * 4 + m] = position[j * 3 + m] - bind[b][m]
        position[j * 3 + m] -= bind[a][m]
      }
      alternate[j * 4 + 3] = b + ((meta >> 8) & 255) / 255
    }
  }
  g.setAttribute('alternate', new T.Float32BufferAttribute(alternate, 4))
}

export const tailoring = `
uniform sampler2D wardrobe,creases;
#ifndef STREET_CAST
uniform sampler2D printer;
vec3 clothPrint(float pattern,vec2 uv) {
  // Cut each seam from the actual printed bolt. Filter with the
  // continuous coordinates to prevent the wrap line going blurry.
  vec2 repeatAt=uv*vec2(13.9,10.425);
  vec2 base=vec2((pattern-19.)*256.+8.,1288.);
  vec2 res=vec2(2048.,2304.);
  vec2 sampleAt=(base+fract(repeatAt)*240.)/res;
  vec2 gradient=repeatAt*vec2(240.,-240.)/res;
  return textureGrad(printer,vec2(sampleAt.x,1.-sampleAt.y),dFdx(gradient),dFdy(gradient)).rgb;
}
#endif
uniform vec4 variation;
vec3 fabric(float part,vec3 tint,vec2 uv,inout vec3 n,float d,float marker){
  // Build a local cotangent frame from the deformed silhouette. The
  // same weave can now catch the sun on a bent sleeve and a flat cuff.
  vec3 u=dFdx(vPos),v=dFdy(vPos);
  vec2 da=dFdx(uv),db=dFdy(uv);
  vec3 du=cross(v,n),dv=cross(n,u);
  vec3 warp=du*da.x+dv*db.x,fill=du*da.y+dv*db.y;
  float size=max(dot(warp,warp),dot(fill,fill));
  vec3 texel=texture2D(wardrobe,uv).rgb;
  vec3 relief=texture2D(creases,uv).rgb*2.-1.;
  float close=1.-smoothstep(4.,22.,d);
  float grain=(1.-relief.z)*.043+.131*dot(relief.xy,vec2(-.58,.79));
  vec3 normalShift=(relief.x*warp+relief.y*fill)*inversesqrt(max(1.e-18,size));
  n=normalize(n+.557*normalShift*close);
  if(d<3.9){
    float thread=noise(uv*vec2(14152.,15297.))-.5;
    grain+=thread*.067*(1.-smoothstep(1.3,3.9,d));
  }
  vec3 rgb=texel;
  float luminance=dot(rgb,vec3(.271,.624,.105));
  if(part==15.){
    // Dye, keeping local texture and the lighter thread of worn denim.
    float washed=.83+.174*smoothstep(.391,.578,luminance);
    vec3 pigment=normalize(tint+.0001)*1.424+.134;
    float denim=smoothstep(.043,.232,texel.b-texel.r);
    float printing=smoothstep(.163,.567,texel.r-texel.b);
    float blank=smoothstep(.59,.85,luminance);
    vec3 hue=mix(pigment,tint,.76*blank);
    vec3 dyed=(.024+1.154*luminance)*hue;
    rgb=mix(rgb,dyed,.632+.336*max(denim,blank));
    rgb=mix(rgb,vec3(.928,.881,.778)*luminance*1.52,printing*.716);
    rgb*=.877+.294*washed;
    rgb*=max(vec3(.518),vec3(1.)+variation.xyz*vec3(.326,.279,.365));
    // Keep the trousers relatively neutral as the shirt dye varies.
    float trouser=smoothstep(.051,.283,marker);
    vec3 muted=(.206+.577*luminance)*(normalize(tint+.0001)*.762+.251);
    rgb=mix(rgb,muted,.723*trouser);
  }
  #ifndef STREET_CAST
  if(part>=18.){
    vec3 dye=part>18.5?clothPrint(part,uv):tint;
    // Preserve stitching, collar edges and the pale shirt inside a
    // suit. Bring the same fold relief through the new fabric.
    float cut=floor(uv.x*4.)+4.*floor(uv.y*3.);
    float lift=cut==4.?1.237:cut==3.?.313:cut==5.?.777:.732;
    float blank=cut==4.?smoothstep(.431,.609,luminance):.0;
    vec3 base=dye*(.156+lift+.797*luminance);
    base=base*(.327+.737*smoothstep(.0,.371,luminance));
    rgb=mix(base,texel,blank*.946+.029);
  }
  #endif
  rgb=clamp(rgb,.032,1.)*(1.+grain);
  return rgb;
}`
