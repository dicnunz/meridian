import { limbHeight } from './valley/leader.js'
import { twigLight, againstLight, treeRange } from './overstory.js'
import { treeStock } from './crown.js'
import * as T from 'three'
import { mesh, shader } from './render.js'
import { hash, ground } from './land.js'

// One set of stem vertices per form, instanced with a root location, a trunk
// scale and a rotation. The packed skeleton is also what the far atlas sees.
const slots = 224
const test = `
  uniform sampler2D boughs;
uniform bool motionFoliage;
  varying vec2 st;
  varying float fade;
  varying float kind;
  vec4 leaves(){
    float tile=floor(kind+.5);
    vec2 cell=vec2(mod(tile,4.),1.-floor(tile*.25));
    vec4 packet=texture2D(boughs,(cell+st)*vec2(.25,.5),casting?.0:fast?(motionFoliage&&!mirroring?-.548:.0):-.49);
    if(packet.a<.232)discard;
    return packet;
  }`
function closeMaterial() {
  return shader(
    twigLight +
      treeRange +
      limbHeight +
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
      float flip=sign(adjust.z), lift=abs(adjust.z)-1.;
      p.y+=leaderRise(position.y,lift);
      p.x*=flip;norm.x*=flip;
      p.xz=spin*p.xz;norm.xz=spin*norm.xz;
      fade=changeover(plant.xyz);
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
        float diffusion=exposure(p-vec3(.0,.42*plant.w,.0),norm,open,info.y);
        scatter=vec3(strength,strength*.52+.51,.941)*diffusion;
      }else{
        p.y-=.22*(1.-smoothstep(.0,.019,position.y));
        float light=.59+.46*max(.0,facing)+.074*norm.y;
        st=uv*plant.w;
        st.y+=leaderRise(position.y,lift);
        scatter=vec3(1.09,1.027,.97)*light;
      }
      project(plant.xyz+p);
    }
    `,
    test +
      againstLight +
      `
    varying vec3 scatter;
    uniform sampler2D bark_brown_02;
    uniform bool coverage;
    void main(){
      vec3 c;
      if(fade>fract(52.982*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715)))))discard;
      float opacity=1.;
      if(kind>=.0){
        vec4 tex=leaves();
        opacity*=smoothstep(.235,.507,tex.a);
        c=foliage(tex.rgb*scatter/max(.473,tex.a),eye+vPos);
        c=transmission(c+vec3(.015,.026,.018),normalize(vPos));
      }else{
        c=texture2D(bark_brown_02,st*.57).rgb*scatter;
      }
      if(!coverage){
        if(opacity<.39)discard;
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
  const mat = closeMaterial()
  const models = []
  let last = ''
  for (let trunk of treeStock()) {
    const g = new T.InstancedBufferGeometry()
    g.setIndex(trunk.index)
    for (let [key, attr] of Object.entries(trunk.attributes)) g.setAttribute(key, attr)
    for (let name of ['plant', 'adjust'])
      g.setAttribute(
        name,
        new T.InstancedBufferAttribute(new Float32Array(4 * slots), 4).setUsage(T.DynamicDrawUsage),
      )
    g.instanceCount = 0
    let plant = mesh(g, mat, 2)
    plant.layers.enable(1)
    plant.userData.kind = 'sapling'
    plant.userData.fixedShade = true
    plant.userData.always = true
    plant.visible = false
    models.push(plant)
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
