import * as T from 'three'
import { waterSurface } from './swell.js'
import { wrap } from './land.js'
import { shader, mesh, geo } from './render.js'

// The rows follow wave height and recorded contacts instead of rotating
// the whole wake as the skipper turns. Draw clear water after lift-off.
const ribbonVertex =
  waterSurface +
  `
  attribute vec4 trail;
  varying vec4 field;
  varying float bandAt;
  varying vec2 foamPosition;
  void main(){
    field=vec4(position.y,trail.z,trail.w,uv.x);
    bandAt=uv.y;
    float age=trail.z;
    float power=trail.w;
    vec2 stern=trail.xy;
    vec2 abeam=vec2(-stern.y,stern.x);
    float side=uv.x;
    float across=position.y;
    float stretch=1.31+(.712+power*2.813)*age+power*.816;
    float beam=mix(1.249,.571,skiff.w);
    float crossFlow=mix(across,max(across,-beam/stretch),skiff.w);
    vec2 q=position.xz+abeam*side*(beam+stretch*crossFlow);
    foamPosition=q;
    field.x=crossFlow*stretch;
    float h=lakeAt(q,-4.).z+.009+.008*windForce()+.002*side*smoothstep(.016,.359,abs(beam+field.x));
    project(vec3(q.x,h,q.y));
  }`
const ribbonFragment = `
  varying vec4 field;
  varying float bandAt;
  varying vec2 foamPosition;
  void main(){
    if(mirroring)discard;
    float age=field.y;
    float power=field.z;
    float offset=field.x;
    float f=1.-smoothstep(1.47,5.63,age);
    float froth=noise(foamPosition*3.518-clock*vec2(.87,.299));
    float drift=noise(foamPosition*.978+clock*.19);
    float grain=noise(foamPosition*15.45+clock*.714);
    float ripples=.19*froth+.27*drift+.24*grain;
    float wake=(.249+.427*power)+(1.238+.557*power)*age;
    float centre=offset+.46*(drift-.45)+.368*(froth-.531)-wake;
    float crest=exp(-abs(centre)*2.621/(.661+.76*age));
    float bubbles=exp(-abs(offset-.074*age)*1.92/(1.41+.354*age));
    float side=1.-smoothstep(.52,1.97+.192*age,abs(offset-.58*wake));
    float churn=.74*exp(-abs(offset+.26)*1.27/(1.52+.356*age))*(1.-smoothstep(.76,4.93,age));
    float run=(.81*crest+.56*bubbles+.41*side)+churn*skiff.w;
    // Break up the feathered leading and outer edges before tapering
    // the strips to the last sample. No four-sided patch at the transom.
    float start=smoothstep(.0,.184,age+.092*(froth-.58));
    float edge=1.-smoothstep(.639,.989,bandAt+.12*(drift-.44));
    float inner=mix(smoothstep(.001,.188,bandAt),1.,skiff.w);
    float alpha=start*edge*inner*f*power*run*clamp(ripples*2.11-.141,.0,1.);
    vec3 col=mix(vec3(.47,.733,.732),vec3(.932,.988,1.),clamp(.984*ripples+.38*run,.0,1.));
    finish(atmos(lit(col),vPos),min(.859,alpha));
  }`
const dropsVertex =
  waterSurface +
  `
  varying vec2 st;
  varying float thick;
  attribute float speck;
  attribute vec4 momentum;
  void main(){
    float side=sign(momentum.z);
    float power=momentum.w;
    float age=position.y;
    float total=abs(momentum.z);
    float kind=step(.83,speck);
    float energy=fract(total*5.413);
    float life=(.173+.522*energy)*(.613+.591*power);
    float time=age+.057*fract(total*2.367);
    st=uv.xy;
    if(time>=life||power<.07){
      gl_Position=vec4(2.,2.,2.,1.);
      return;
    }
    float a=time/life;
    vec2 along=momentum.xy;
    vec2 right=vec2(-along.y,along.x);
    float spread=fract(53.724*total);
    float backstep=.17+2.326*fract(total*2.2713);
    float back=backstep+time*(.44+5.262*fract(72.254*total));
    float across=mix(1.368,.958,skiff.w)+.24*spread+time*(1.424+4.628*spread)*(.46+.543*power);
    back-=skiff.w*(1.144+.473*energy);
    vec2 point=position.xz+side*right*across-along*back;
    float height=lakeAt(point,-4.).z+.017+4.59*time*(life-time);
    float radius=(.028+.055*a+.048*spread)*(.39+.684*power);
    radius*=mix(.984,.228,kind);
    float white=1.-smoothstep(.41,1.,a);
    thick=white*(.25+.531*fract(11.827*total))*power;
    thick*=mix(.512,1.232,kind);
    vec3 vertex=vec3(point.x,height,point.y)+vec3(radius*uv.xy,.0)*mat3(viewMatrix);
    project(vertex);
  }`
const dropsFragment = `
  varying vec2 st;
  varying float thick;
  void main(){
    if(mirroring)discard;
    float strength=1.-smoothstep(.0,1.,dot(st,st));
    strength*=.76+.32*noise(st*3.8);
    vec3 foam=vec3(.94,.974,1.);
    finish(atmos(lit(foam),vPos),strength*thick);
  }`
const limit = 106,
  scatter = 29,
  columns = 8,
  stride = columns * 2
export function floatWake() {
  let surface, rain
  function init() {
    const strip = [],
      uv = [],
      points = [],
      links = [],
      st = [],
      specks = [],
      vectors = []
    for (let i = 0; i < limit; i++) {
      for (let side of [-1, 1]) {
        for (let j = 0; j < columns; j++) {
          const h = uv.length / 2
          uv.push(side, j / (columns - 1))
          if (j && i) strip.push(h - 1 - stride, h - stride, h, h - 1 - stride, h, h - 1)
        }
      }
    }
    const geometry = geo(
      {
        position: [new Float32Array(3 * stride * limit), 3],
        uv: [uv, 2],
        trail: [new Float32Array(4 * stride * limit), 4],
      },
      strip,
    )
    const options = { transparent: true, depthWrite: false, forceSinglePass: true }
    surface = mesh(geometry, shader(ribbonVertex, ribbonFragment, options), 5)
    surface.userData.always = true
    surface.userData.kind = 'wake'
    for (let n = 0; n < scatter * 2 * 15; n++) {
      for (let j = 0; j < 4; j++) {
        points.push(0, 0, 0)
        vectors.push(0, 0, 0, 0)
        st.push(j === 1 || j === 2 ? 1 : -1, j > 1 ? 1 : -1)
        specks.push((n * 0.61803399) % 1)
      }
      const t = n * 4
      links.push(t, t + 1, t + 2, t, t + 2, t + 3)
    }
    const g = geo({ position: [points, 3], uv: [st, 2], speck: [specks, 1], momentum: [vectors, 4] }, links)
    rain = mesh(g, shader(dropsVertex, dropsFragment, options), 6)
    rain.userData.always = true
    rain.userData.kind = 'spray'
    for (const part of [surface, rain])
      for (const buffer of Object.values(part.geometry.attributes))
        if (buffer.itemSize >= 3) buffer.setUsage(T.DynamicDrawUsage)
  }
  function upload(buffer, used) {
    buffer.clearUpdateRanges()
    buffer.addUpdateRange(0, buffer.itemSize * used)
    buffer.needsUpdate = true
  }
  return (p) => {
    const q = p.mode === 'boat' ? p.boat : p.plane,
      contacts = q?.path
    if (!contacts || contacts.length < 2 || q.started - contacts.at(-1).t > 5.631) {
      if (surface) surface.visible = rain.visible = false
      return
    }
    if (!surface) init()
    surface.visible = true
    const { position, trail } = surface.geometry.attributes
    const { position: location, momentum } = rain.geometry.attributes
    let i = 0,
      count = 0
    for (let n = contacts.length - 1; n >= 0 && i < limit; n--) {
      const a = contacts[n]
      const age = q.started - a.t
      if (age > 5.66 || age < 0) break
      const x = p.x + wrap(a.x - p.x)
      for (let j = 0; j < stride; j++) {
        const index = i * stride + j
        const edge = -0.621 + (1.621 * (j % columns)) / (columns - 1)
        position.setXYZ(index, x, edge, a.z)
        trail.setXYZW(index, a.u, a.v, age, a.power)
      }
      i++
      if (age > 0.812 || count >= scatter * 2 * 15) continue
      for (let side of [-1, 1])
        for (let j = 0; j < scatter; j++) {
          let seed = (j + 0.156 + a.phase * 0.13) * side
          for (let k = 0; k < 4; k++) {
            const idx = count * 4 + k
            location.setXYZ(idx, x, age, a.z)
            momentum.setXYZW(idx, a.u, a.v, seed, a.power)
          }
          count++
        }
    }
    surface.geometry.setDrawRange(0, Math.max(0, i - 1) * (columns - 1) * 12)
    rain.visible = count > 0
    rain.geometry.setDrawRange(0, count * 6)
    upload(position, i * stride)
    upload(trail, i * stride)
    if (count) {
      upload(location, count * 4)
      upload(momentum, count * 4)
    }
  }
}
