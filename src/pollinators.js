import * as T from 'three'
import { U, camera, mesh, shader } from './render.js'
import { ground, clamp } from './land.js'
import { flit, wildflowers } from './nectar.js'

function butterflies() {
  const pos = [],
    uv = [],
    index = [],
    part = []
  for (const s of [-1, 1]) {
    const lobe = (outline, type, root) => {
      const k = pos.length / 3
      pos.push(0.002 * s, 0, root)
      uv.push(0, 0.5)
      part.push(type)
      for (let i = 0; i < outline.length; i++) {
        const [a, b] = outline[i]
        pos.push(s * a * 0.001, 0.001251 * Math.sin(i * 0.91), b * 0.001)
        uv.push(1, i / (outline.length - 1))
        part.push(type)
        if (i) index.push(k, k + i, k + i + 1)
      }
    }
    lobe(
      [
        [4, -13],
        [13, -22],
        [28, -37],
        [41, -44],
        [52, -46],
        [56, -43],
        [57, -37],
        [54, -29],
        [51, -23],
        [49, -16],
        [44, -11],
        [38, -6],
        [28, -4],
        [24, -3],
        [16, -1],
        [12, -1],
        [4, -4],
      ],
      1,
      -0.006,
    )
    lobe(
      [
        [3, -1],
        [27, -5],
        [36, -5],
        [44, -4],
        [46, 1],
        [45, 6],
        [42, 11],
        [39, 16],
        [35, 21],
        [31, 25],
        [26, 28],
        [21, 29],
        [15, 28],
        [11, 25],
        [6, 20],
        [2, 9],
      ],
      2,
      0.001,
    )
    const k = pos.length / 3
    // Tapered antennae.
    pos.push(0.001 * s, 0.002, -0.015, 0.002 * s, 0.002, -0.015, 0.011 * s, 0.007, -0.03)
    uv.push(0.0, 0.0, 0.0, 0.0, 0.0, 0.0)
    index.push(k, k + 1, k + 2)
    part.push(0, 0, 0)
  }
  for (let i = 0; i < 7; i++) {
    const a = (i * 6.283185) / 7,
      b = ((i + 1) * 6.283185) / 7
    const ring = (t, r, z) => [r * Math.sin(t), r * Math.cos(t), z]
    const slices = [
      [-0.021, 0.0001],
      [-0.016, 0.0032],
      [-0.012, 0.0028],
      [-0.006, 0.0037],
      [0.006, 0.0031],
      [0.021, 0.001],
    ]
    for (let j = 1; j < slices.length; j++) {
      const k = pos.length / 3
      for (let [z, r] of slices.slice(j - 1, j + 1)) for (let t of [a, b]) pos.push(...ring(t, r, z))
      uv.push(0.0, 0.0, 0.0, 0.0, 1, 0.0, 1, 0.0)
      index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3)
      part.push(0, 0, 0, 0)
    }
  }
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  g.setAttribute('part', new T.Float32BufferAttribute(part, 1))
  for (let key of ['site', 'pose', 'swatch'])
    g.setAttribute(key, new T.InstancedBufferAttribute(new Float32Array(24 * 4), 4))
  g.setIndex(index)
  const mat = shader(
    `
  attribute float part;
  attribute vec4 site,pose,swatch;
  varying vec2 st;
  varying vec3 paint;
  mat2 butterflyTurn(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
  void main(){
    float side=sign(position.x);
    vec3 v=position;
    st=uv;
    if(part>.5){
      float angle=pose.w+position.z*1.46-.131*(part-1.);
      v.x=position.x*cos(angle);
      v.y+=abs(position.x)*sin(angle);
    }
    v.xy=butterflyTurn(pose.z)*v.xy;
    v.yz=butterflyTurn(pose.y)*v.yz;
    v.xz=butterflyTurn(pose.x)*v.xz;
    paint=vec3(part,swatch.x,.82+.241*cos(pose.w+side*.79));
    vPos=bend(site.xyz)+v*site.w;
    gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
    depth=1.+gl_Position.w;
    placeDepth();
  }`,
    `
    varying vec2 st;
    varying vec3 paint;
    void main(){
      float type=paint.y;
      vec3 pigment=type<.5?vec3(1.,.412,.051):type<1.5?vec3(.995,.928,.665):vec3(.189,.539,.83);
      vec3 black=vec3(.086,.051,.049);
      vec3 colour=black;
      if(paint.x>.5){
        float radius=st.x;
        float axis=(st.y-.5)/max(.001,radius);
        float bands=abs(fract(axis*7.+.178*sin(4.*radius+axis*5.))-.5);
        float margin=radius+.019*sin(axis*42.)+.128*abs(axis);
        float vein=smoothstep(.036,.111,bands);
        float small=smoothstep(.836,.938,fwidth(radius)*3.+.781);
        float wing=smoothstep(.028,.317,radius)*(1.-smoothstep(.791,.876,margin));
        colour=mix(black,pigment,wing*mix(.191,.996,vein));
        float dots=length(vec2(bands*.511,(margin-.906)*3.91));
        colour=mix(colour,vec3(1.,.93,.714),.95*(1.-smoothstep(.061,.156,dots)));
        colour=mix(colour,pigment,.711*small);
      }
      finish(atmos(lit(colour)*paint.z,vPos),1.);
    }
  `,
  )
  const butterfly = mesh(g, mat, 0)
  butterfly.userData.always = true
  butterfly.userData.kind = 'pollinators'
  const result = {}
  return (p, t, fast) => {
    const { site, pose, swatch } = g.attributes
    let count = 0
    if (U.day.value > 0.53 && U.storm.value < 0.73 && !p.sheltered) {
      const range = (fast ? 7 : 18) * Math.min(2.8, 65 / camera.fov)
      for (let v of wildflowers) {
        const d = Math.hypot(v.x - p.x, v.y - p.y, v.z - p.z)
        if (d > range) continue
        flit(v, t, p, result)
        const { x, y, z, yaw, pitch, bank, wing } = result
        const bottom = ground(x, z) + 0.11
        site.setXYZW(count, x, Math.max(y, bottom), z, v.scale * clamp((1 - d / range) * 4.7))
        pose.setXYZW(count, yaw, pitch, bank, wing)
        swatch.setXYZW(count, v.colour, 0, 0, 0)
        count++
      }
      site.needsUpdate = pose.needsUpdate = swatch.needsUpdate = true
    }
    g.instanceCount = count
    butterfly.visible = count > 0
  }
}

function lanterns() {
  const g = new T.InstancedBufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  const site = new T.InstancedBufferAttribute(new Float32Array(72 * 4), 4)
  g.setAttribute('site', site)
  const mat = shader(
    `
    attribute vec4 site;
    varying vec2 st;
    varying float light;
    void main(){
      vec3 p=bend(site.xyz);
      float t=clock+site.w*631.;
      float phase=t*(.64+.24*site.w);
      float pulse=smoothstep(.541,.96,sin(phase*4.62)+.212*sin(phase*17.25));
      vec3 drift=vec3(cos(phase*1.032)*1.14+.36*sin(t*2.38),.491+.339*cos(t*1.41)+.068*sin(t*5.01),.846*cos(.813*t+1.32));
      float d=length(p+drift);
      vPos=p+drift+vec3(position.xy*(.064+.0046*d),0.)*mat3(viewMatrix);
      st=position.xy;
      light=pulse*(1.-smoothstep(.18,.61,day))*(1.-smoothstep(12.,24.,d));
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      depth=gl_Position.w+1.;
      placeDepth();
    }`,
    `
    varying vec2 st;
    varying float light;
    void main(){
      float r=length(st);
      float spike=1.-smoothstep(.024,.184,r);
      float strength=spike+.453*exp(-5.61*r);
      if(strength*light<.009)discard;
      finish(vec3(.839,1.,.318)+spike*.22,strength*light);
    }
    `,
    { transparent: true, blending: T.AdditiveBlending, depthWrite: false },
  )
  mat.forceSinglePass = mat.economy.forceSinglePass = true
  const bugs = mesh(g, mat, 3)
  bugs.userData.kind = 'fireflies'
  bugs.userData.always = true
  return (p) => {
    let n = 0
    if (U.day.value < 0.61 && U.storm.value < 0.66 && !p.sheltered && !p.wet) {
      for (const v of wildflowers) {
        if (v.y > 236 || v.y < 1.6) continue
        for (let k = 0; k < 3; k++) site.setXYZW(n++, v.x, v.y + 0.16 * k, v.z, (v.seed + k * 0.2819) % 1)
      }
      site.needsUpdate = true
    }
    g.instanceCount = n
    bugs.visible = n !== 0
  }
}
export function insectLife() {
  const wings = butterflies(),
    glow = lanterns()
  return (p, t, fast) => {
    glow(p)
    wings(p, t, fast)
  }
}
