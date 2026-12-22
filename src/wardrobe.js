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
  if (Array.isArray(wardrobeData) && wardrobeData[3]) {
    // The same vertex appears in the same shadow on all three cuts.
    const shade = meshBytes(wardrobeData[3])
    let p = 0
    for (let i = 0; i < rack.length; i++) {
      if (i % 14 >= 12) continue
      const n = shade[p] | (shade[p + 1] << 8)
      if (n !== rack[i].size) throw Error('Stale clothing exposure table')
      rack[i].shade = shade.subarray(p + 2, p + 2 + n)
      p += n + 2
    }
    if (p !== shade.length) throw Error('Incomplete clothing exposure table')
  }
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
  const wrist = 0.781 * 20000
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

// Reach the first ring of the moving palm directly. A separate rigid
// cuff makes a visible bracelet as soon as the hand bends or rotates.
function borderOf(part) {
  if (part.rims) return part.rims
  const { idx, vertices: v } = part
  const edges = new Map()
  for (let i = 0; i < idx.length; i++) {
    const a = idx[i],
      b = idx[i % 3 === 2 ? i - 2 : i + 1]
    const key = Math.min(a, b) * 65536 + Math.max(a, b)
    if (edges.has(key)) edges.delete(key)
    else edges.set(key, [a, b])
  }
  const next = new Map(edges.values())
  return (part.rims = [-1, 1].map((side) => {
    let first,
      score = Infinity
    for (let a of next.keys()) {
      const k = 6 * a
      if (v[k] * side < 0 || Math.abs(v[k + 1]) > 15886) continue
      const dev = Math.abs(Math.atan2(v[k] - 3800 * side, v[k + 2] - 160))
      if (dev < score) {
        first = a
        score = dev
      }
    }
    let i = first
    const rim = []
    do {
      if (i === undefined || rim.length > 40) throw Error('Open forearm contour')
      rim.push(i)
      i = next.get(i)
    } while (i !== first)
    return rim
  }))
}
function wrist(B, side, skin) {
  const { begin, part } = B.garments[2],
    ring = borderOf(part)[side < 0 ? 0 : 1]
  const hand = B.nodes.length
  manus(B, side, skin)
  const first = B.nodes.length
  // Duplicate only the material boundary. Keep the rest of the hand
  // coordinates and all the finger morph targets in their joint frame.
  const origin = bind[B.joint]
  for (let i = 0; i < 16; i++) {
    const at = (hand + i) * 3
    B.vertex(B.pos[at] + origin[0], B.pos[at + 1] + origin[1], B.pos[at + 2] + origin[2], skin, 17, 0.977)
  }
  let i = 0,
    j = 0
  while (i < ring.length || j < 16) {
    const a = begin + ring[i % ring.length],
      b = first + (j % 16)
    if ((i + 0.5) * 16 < (j + 0.5) * ring.length) {
      B.index.push(a, b, begin + ring[++i % ring.length])
    } else {
      B.index.push(a, b, first + (++j % 16))
    }
  }
  ;(B.garments.wrists ??= []).push({ hand, first })
}
function smoothWrists(g, wrists) {
  const pos = g.attributes.position.array,
    normal = g.attributes.normal.array
  for (const { hand, first } of wrists)
    for (let i = 0; i < 16; i++) {
      const a = 3 * (hand + i),
        b = 3 * (first + i)
      let length = 0
      for (let k = 0; k < 3; k++) {
        pos[b + k] = pos[a + k]
        normal[a + k] += normal[b + k]
        length += normal[a + k] ** 2
      }
      length = 1 / Math.sqrt(length || 1)
      for (let k = 0; k < 3; k++) normal[b + k] = normal[a + k] *= length
    }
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
      const material =
        type === 15 ? (top ? (pattern?.material ?? (style === 5 ? 15.11 : 15)) : 15.32) : type
      // The fractional material bands stay disjoint. Lighting the
      // material after dyeing avoids washing a shadow out of the weave.
      const cavity = part.shade && material < 17 ? (255 - part.shade[i]) * (0.078 / 255) : 0
      B.vertex(
        T.MathUtils.lerp(v[k] * 0.00005, 0.19 * Math.sign(v[k]), under),
        height,
        T.MathUtils.lerp(v[k + 2] * 0.00005, 0.008, under),
        type === 17 ? skin : type === 16 ? 0xdbc6aa : top ? cloth : trouser,
        material + cavity,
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
      B.joint = 11 + k * 3
      wrist(B, side, skin)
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
  if (garments.wrists) smoothWrists(g, garments.wrists)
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
  if(d<6.1){
    // Resolve diagonal twill and the fine orthogonal yarns only
    // as long as the screen can separate them. Keep the latent
    // frequency of the weave out of distant moving silhouettes.
    vec2 warpUV=uv*vec2(12521.,10631.);
    float weave=warpUV.x*.67+warpUV.y*.44;
    vec2 span=fwidth(warpUV);
    float alias=1.-smoothstep(.312,1.315,max(span.x,span.y));
    float thread=noise(warpUV)-.5;
    float twill=sin(6.283*weave);
    float woof=sin(6.283*warpUV.x)*sin(6.283*warpUV.y);
    grain+=(thread*.154+alias*(.103*twill+.064*woof))*(1.-smoothstep(.94,6.1,d));
  }
  vec3 rgb=texel;
  float luminance=dot(rgb,vec3(.271,.624,.105));
  float cut=floor(uv.x*4.)+4.*floor(uv.y*3.);
  float cavity=.0;
  if(part==15.){
    // Separate the shirt and bib, piping, printed areas, buttons,
    // shirt under a jacket, rubber trims and the lining of the shoes.
    bool lower=marker>.239;
    cavity=(marker-(lower?.32:marker>.093?.11:.0))*(1./.078);
    vec3 ink=tint;
    vec3 worn=mix(vec3(.205,.279,.351),vec3(.471,.502,.507),.5+.5*variation.x);
    vec3 pick=variation.x<-.43?vec3(.582,.292,.206):
              variation.x<-.12?vec3(.184,.259,.303):
              variation.x<.13?vec3(.359,.387,.311):
              variation.x<.39?vec3(.621,.526,.423):
              variation.x<.649?vec3(.244,.182,.154):
              variation.x<.829?vec3(.571,.653,.671):vec3(.187,.184,.204);
    // A limited range of natural dyes keeps the albedo under the
    // same exposure in street light, skylight and at the counter.
    ink=mix(ink,pick,.763*smoothstep(.035,.53,abs(variation.z)));
    ink*=.923+.189*variation.y;
    ink=mix(ink,vec3(dot(ink,vec3(.271,.624,.105))),.141);
    vec3 denim=mix(worn,vec3(.177,.236,.303),.411-.239*variation.z);
    denim=mix(denim,variation.y>.0?vec3(.371,.328,.288):vec3(.176,.174,.163),smoothstep(.593,.894,abs(variation.y)));
    if(lower){
      if(cut==4.||cut==7.){
        vec3 neutral=mix(.717*tint,cut==4.?vec3(.138,.139,.144):vec3(.156,.173,.192),.507);
        rgb=neutral*(.119+5.287*luminance);
        if(cut==7.)rgb=mix(rgb,texel*.78,smoothstep(.247,.471,luminance));
      }else{
        rgb=mix(denim,tint,.136)*(.084+2.732*luminance);
        rgb+=vec3(.144,.132,.104)*smoothstep(.294,.573,luminance);
        rgb=mix(rgb,texel,.188);
      }
    }else if(cut==5.){
      float bib=smoothstep(.027,.178,texel.b-texel.r);
      vec3 workwear=denim*(.068+1.782*luminance);
      vec3 undershirt=mix(ink,vec3(.826,.767,.681),.376-.253*variation.w);
      rgb=mix(undershirt*luminance,workwear,bib);
      rgb+=vec3(.149,.153,.162)*smoothstep(.54,.881,luminance)*bib;
      rgb=mix(rgb,texel,(1.-smoothstep(.121,.283,luminance))*.834);
    }else if(cut==4.){
      vec3 wool=vec3(.107,.121,.146)+.05*variation.xyz;
      wool=mix(wool,.41*ink,.491);
      rgb=wool*(.078+5.817*luminance);
      rgb=mix(rgb,texel*vec3(.847,.828,.787),smoothstep(.234,.428,luminance));
    }else if(cut==1.||cut==2.){
      float striped=cut==1.?1.:smoothstep(.004,.025,texel.r-texel.g);
      vec3 canvas=.418*ink+.093*normalize(ink+.001);
      vec3 facing=canvas*(.114+3.752*luminance);
      vec3 weave=(.434*ink+vec3(.088,.083,.079))*(.19+3.592*luminance);
      weave+=vec3(.161,.144,.131)*smoothstep(.179,.422,luminance);
      rgb=mix(facing,weave,striped);
      rgb=mix(rgb,texel*.79,.178+.519*smoothstep(.453,.852,luminance));
    }else if(cut==3.){
      rgb=ink*(.073+1.039*luminance);
      rgb=mix(rgb,vec3(.871,.824,.731),smoothstep(.801,.95,luminance)*.828);
    }else{
      float band=smoothstep(.039,.186,texel.r-texel.b);
      rgb=ink*(.059+2.912*luminance);
      rgb=mix(rgb,vec3(.831,.788,.713)*luminance*1.498,band);
    }
  }else if(part==16.){
    cavity=(marker-1.)*(1./.078);
    vec3 leather=variation.x<-.113?vec3(.182,.126,.093):vec3(.356,.214,.128);
    if(cut==8.)rgb=mix(leather*max(.023,3.141*luminance),texel,.204);
    else if(cut==10.)rgb+=max(.032,luminance)*vec3(.711,.688,.624)*(.622+.549*variation.x);
    else rgb*=.854+.108*variation.z;
  }
  #ifndef STREET_CAST
  if(part>=18.){
    vec3 dye=part>18.5?clothPrint(part,uv):tint;
    // Preserve stitching, collar edges and the pale shirt inside a
    // suit. Bring the same fold relief through the new fabric.
    float lift=cut==4.?1.237:cut==3.?.313:cut==5.?.777:.732;
    float blank=cut==4.?smoothstep(.431,.609,luminance):.0;
    vec3 base=dye*(.156+lift+.797*luminance);
    base=base*(.327+.737*smoothstep(.0,.371,luminance));
    rgb=mix(base,texel,blank*.946+.029);
  }
  #endif
  rgb=clamp(rgb,.028,.921)*(1.+grain)*(1.-.628*clamp(cavity,.0,1.));
  return rgb;
}`
