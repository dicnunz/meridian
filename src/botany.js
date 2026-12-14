import { meshBytes } from './archive.js'
import * as T from 'three'
import { mesh, shader } from './render.js'
import { hash, ground } from './land.js'

// One set of stem vertices per form, instanced with a root location, a trunk
// scale and a rotation. The packed skeleton is also what the far atlas sees.
const slots = 224
function form(numbers, offset) {
  const limbs = numbers[offset++],
    shoots = numbers[offset++]
  const points = [],
    normals = [],
    st = [],
    info = [],
    indices = []
  const vertex = (x, y, z, nx, ny, nz, u, v, id, light) => {
    points.push(x, y, z)
    normals.push(nx, ny, nz)
    st.push(u, v)
    info.push(id, light)
  }
  const strip = () => {
    let n = points.length / 3
    indices.push(n, n + 1, n + 2, n, n + 2, n + 3)
  }
  for (let j = 0; j < limbs; j++) {
    let k = offset
    offset += 8
    const ax = numbers[k] / 30720,
      ay = numbers[k + 1] / 30720,
      az = numbers[k + 2] / 30720
    const bx = numbers[k + 3] / 30720,
      by = numbers[k + 4] / 30720,
      bz = numbers[k + 5] / 30720
    const r = numbers[k + 6] / 30720,
      s = numbers[k + 7] / 30720
    const d = Math.hypot(bx - ax, by - ay, bz - az)
    let dx = (bx - ax) / d,
      dy = (by - ay) / d,
      dz = (bz - az) / d
    const h = Math.hypot(dx, dz)
    const x = h ? dz / h : 1,
      z = h ? -dx / h : 0
    let n = r > 0.013 ? 12 : r > 0.0056 ? 7 : r > 0.003 ? 5 : 3
    const ring = (i, tip) => {
      const angle = (i / n) * Math.PI * 2
      let a = Math.cos(angle),
        b = Math.sin(angle)
      let nx = x * a + dy * z * b,
        ny = (dz * x - z * dx) * b,
        nz = z * a - dy * x * b
      const f = (tip ? s : r) * (1 + 0.059 * Math.cos(angle * 5))
      const extension = (tip ? 1 : -1) * Math.min(0.00165, f * 0.28)
      vertex(
        (tip ? bx : ax) + f * nx + extension * dx,
        (tip ? by : ay) + f * ny + extension * dy,
        (tip ? bz : az) + f * nz + extension * dz,
        nx,
        ny,
        nz,
        (i / n) * r * Math.PI * 2,
        tip ? d : 0,
        -1,
        0.94,
      )
    }
    for (let a = 0; a < n; a++) {
      strip()
      ring(a, false)
      ring(a + 1, false)
      ring(a + 1, true)
      ring(a, true)
    }
  }
  for (let j = 0; j < shoots; j++) {
    let k = offset
    offset += 11
    const type = numbers[k + 9]
    const lum = numbers[k + 10] / 4096
    const vx = numbers[k + 3],
      vy = numbers[k + 4],
      vz = numbers[k + 5]
    let dx = numbers[k + 6],
      dy = numbers[k + 7],
      dz = numbers[k + 8]
    let nx = vy * dz - vz * dy,
      ny = vz * dx - vx * dz,
      nz = vx * dy - vy * dx
    let len = Math.hypot(nx, ny, nz) || 1
    nx /= len
    ny /= len
    nz /= len
    strip()
    for (let i = 0; i < 4; i++) {
      let f = i === 0 || i === 3 ? -1 : 1,
        g = i < 2 ? 0 : 1
      vertex(
        (numbers[k] + f * vx + g * dx) / 30720,
        (numbers[k + 1] + f * vy + g * dy) / 30720,
        (numbers[k + 2] + f * vz + g * dz) / 30720,
        nx,
        ny,
        nz,
        f < 0 ? 0.002 : 0.998,
        g ? 0.998 : 0.002,
        type,
        lum,
      )
    }
  }
  const g = new T.InstancedBufferGeometry()
  for (let [name, values, size] of [
    ['position', points, 3],
    ['normal', normals, 3],
    ['uv', st, 2],
    ['info', info, 2],
  ]) {
    g.setAttribute(name, new T.Float32BufferAttribute(values, size))
  }
  for (let name of ['plant', 'adjust']) {
    g.setAttribute(
      name,
      new T.InstancedBufferAttribute(new Float32Array(4 * slots), 4).setUsage(T.DynamicDrawUsage),
    )
  }
  g.setIndex(indices)
  g.instanceCount = 0
  return { g, offset }
}

const test = `
  uniform sampler2D boughs;
  varying vec2 st;
  varying float fade;
  varying float kind;
  vec4 leaves(){
    float tile=floor(kind+.5);
    vec2 cell=vec2(mod(tile,4.),1.-floor(tile*.25));
    vec4 packet=texture2D(boughs,(cell+st)*vec2(.25,.5));
    if(packet.a<.232)discard;
    return packet;
  }`
function closeMaterial() {
  return shader(
    `
    attribute vec2 info;
    attribute vec4 plant,adjust;
    varying vec2 st;
    varying vec3 scatter;
    varying float kind,fade;
    void main(){
      vec3 p=position*plant.w;
      vec3 norm=normal;
      mat2 spin=mat2(adjust.y,adjust.x,-adjust.x,adjust.y);
      p.x*=adjust.z;norm.x*=adjust.z;
      p.xz=spin*p.xz;norm.xz=spin*norm.xz;
      float dist=length(bend(plant.xyz));
      fade=fast?smoothstep(12.,16.,dist):smoothstep(35.,44.,dist);
      if(fade>.999){gl_Position=vec4(2.,2.,2.,1.);return;}
      float diameter=max(.0,position.y);
      kind=floor(info.x+.5);
      float facing=dot(norm,sun);
      float strength=adjust.w;
      if(kind>=0.){
        // Combined wind load at the attachment and flutter at the tip.
        vec3 location=plant.xyz+p;
        float phase=location.x*.181+location.z*.236+clock*1.71;
        float gust=.063*sin(phase)+.046*cos(phase*.83-clock*.51);
        p.x+=gust*diameter*diameter+.029*uv.y*sin(phase*3.1+location.y*1.41);
        p.z+=.033*diameter*sin(phase*.71)+.021*uv.y*cos(phase*2.3);
        st=uv;
        float radius=length(position.xz);
        float open=clamp(.38+diameter*.65+radius*.65,.35,1.18);
        float light=.765+.224*abs(facing)+.19*max(.0,dot(sun,normalize(position-vec3(0.,.42,0.))));
        float diffusion=info.y*open*light;
        scatter=vec3(strength,strength*.52+.51,.941)*diffusion;
      }else{
        p.y-=.22*(1.-smoothstep(.0,.019,position.y));
        float light=.59+.46*max(.0,facing)+.074*norm.y;
        st=uv*plant.w;
        scatter=vec3(1.09,1.027,.97)*light;
      }
      project(plant.xyz+p);
    }
    `,
    test +
      `
    varying vec3 scatter;
    uniform sampler2D bark_brown_02;
    uniform bool coverage;
    void main(){
      vec3 c;
      float opacity=1.-fade;
      if(kind>=.0){
        vec4 tex=leaves();
        opacity*=smoothstep(.235,.507,tex.a);
        c=foliage(tex.rgb*scatter/max(.911,tex.a),eye+vPos);
        c+=vec3(.008,.024,.011);
      }else{
        c=texture2D(bark_brown_02,st*.57).rgb*scatter;
      }
      if(fast||!coverage){
        if(opacity<.39||fade>fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
        opacity=1.;
      }
      float shade=min(direct(vPos),linenShade(vPos));
      finish(atmos(lit(c)*shade+streetBounce(c),vPos),opacity);
    }`,
    {
      alphaToCoverage: true,
      mask:
        test +
        `
      void main(){
        if(fade>.49)discard;
        if(kind>=.0&&leaves().a<.36)discard;
        gl_FragColor=vec4(1.);
      }`,
    },
  )
}
export function saplings(collisions) {
  const bytes = meshBytes(treeData)
  const numbers = new Int16Array(bytes.buffer)
  const mat = closeMaterial()
  const models = []
  let last = '',
    index = 0
  for (let k = 0; k < 12; k++) {
    const { g, offset } = form(numbers, index)
    let plant = mesh(g, mat, 2)
    plant.layers.enable(1)
    plant.userData.kind = 'sapling'
    plant.userData.fixedShade = true
    plant.userData.always = true
    plant.visible = false
    models.push(plant)
    index = offset
  }
  return (p, chunks, fast) => {
    const high = p.y - ground(p.x, p.z) > 63
    const key = [Math.floor(p.x / 3), Math.floor(p.z / 3), chunks.size, high, fast].join()
    if (key === last) return
    last = key
    collisions.length = 0
    const range = fast ? 21 : 49
    for (let obj of models) {
      obj.geometry.instanceCount = 0
      obj.visible = false
    }
    if (high) return
    for (let tree of chunks.values()) {
      if (!tree) continue
      const data = tree.geometry.userData
      const [x, z] = data.center
      if (Math.max(Math.abs(p.x - x), Math.abs(p.z - z)) > range + 94) continue
      for (let [a, h, b, w, type, bright, flip] of data.trees) {
        const distance = Math.hypot(p.x - a, p.z - b)
        if (distance > range) continue
        if (type % 4 !== 3 && distance < 16) collisions.push([a, h, b, w * 0.017])
        const obj = models[type],
          g = obj.geometry
        const k = g.instanceCount
        if (k >= slots) continue
        const angle = (hash(a * 8, b * 8, 1009) - 0.5) * 0.93
        g.attributes.plant.setXYZW(k, a, h, b, w)
        g.attributes.adjust.setXYZW(k, Math.sin(angle), Math.cos(angle), flip, bright)
        obj.visible = true
        g.instanceCount++
      }
    }
    for (let { geometry: g } of models)
      if (g.instanceCount > 0) {
        for (let attr of [g.attributes.plant, g.attributes.adjust]) {
          attr.clearUpdateRanges()
          attr.addUpdateRange(0, g.instanceCount * 4)
          attr.needsUpdate = true
        }
      }
  }
}
