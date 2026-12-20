// The full districts and these reduced masses share a single cutoff
// and a single residency list. A turn or a mirror view must not expose
// two profiles at once, or leave an empty park underneath a tower.
import {
  InstancedBufferGeometry,
  InstancedInterleavedBuffer,
  InterleavedBufferAttribute,
  Float32BufferAttribute,
  DynamicDrawUsage,
} from 'three'
import { shader, U, mesh } from '../render.js'
import { recordWidth, nearLimit, districtVolume, selectTowns } from './outline.js'
const link = `
varying vec2 trim;
flat varying vec4 colour;
flat varying vec3 information;
flat varying vec2 extent;
`
const high =
  link +
  `
attribute vec4 ridge;
attribute vec4 bearing;
attribute vec4 finishCode;
vec3 unpackRGB(float t){
  vec3 c=mod(floor(t/vec3(65536.,256.,1.)),256.);
  return c/255.;
}
void main(){
   vec2 a=vec2(bearing.x,-bearing.y);
   vec2 b=bearing.yx;
   // The sightline to the local tangent plane must wrap, even in a
   // rear view or when the eye has passed over the axis of the ring.
   float phase=(eye.x-ridge.x)/R;
   vec2 face=vec2((R-eye.y)*sin(phase),eye.z-ridge.z);
   float side=position.z;
   vec3 point=ridge.xyz;
   float level=1.;
   vec2 s=position.xy;
   vec2 scale=bearing.zw;
   vec3 shade=vec3(1.);
   float signA=dot(face,a)<.0?-1.:1.;
   float signB=dot(face,b)<.0?-1.:1.;
   if(side<.5){
       trim=position.xy*bearing.zw;
       extent=bearing.zw;
   }else{
       float turn=side<1.5?signA:signB;
       shade=side<1.5?vec3(a.x,0.,a.y)*turn:vec3(b.x,0.,b.y)*turn;
       level=position.y*.5+.5;
       s=side<1.5?vec2(turn,position.x):vec2(position.x,turn);
       float halfSide=side<1.5?bearing.w:bearing.z;
       trim=vec2(position.x*halfSide,level*ridge.w);
       extent=vec2(halfSide,ridge.w);
   }
   point.xz+=a*(scale.x*s.x)+b*(scale.y*s.y);
   point.y-=(1.-level)*ridge.w;
   colour=vec4(unpackRGB(side<.5?finishCode.y:finishCode.x),side<.5?1.:dot(shade,sun));
   information=vec3(finishCode.z,finishCode.w,side);
   project(point);
}
`
const low =
  link +
  `
void main(){
   vec3 c=colour.rgb;
   float detail=information.x;
   float seed=information.y;
   float light=colour.a;
   float night=1.-smoothstep(.05,.84,day);
   vec2 px=fwidth(trim);
   float aa=max(.064,max(px.x,px.y));
   float full=1.-smoothstep(.93,6.72,aa);
   float cluster=fract(seed*.021436);
   vec3 glow=vec3(.0);
   vec3 lamps=mix(vec3(1.,.613,.181),vec3(.561,.749,1.),smoothstep(.68,.833,cluster));
   if(information.z<.5){
      vec2 edge=extent-abs(trim);
      float gutter=min(edge.x,edge.y);
      float rim=1.-smoothstep(.08,.41+.67*aa,gutter);
      float house=1.-smoothstep(.124,.436+aa*.031,length(trim/max(extent,vec2(.1))+.17));
      float slope=detail==1.?.817+.224*smoothstep(-.17,.18,trim.y/max(.5,extent.y)):.965;
      c*=slope*(.88+.216*cluster);
      c*=1.+full*(.218*rim-.237*house);
      if(detail==3.)glow=vec3(.9,.145,.053)*night;
   }else{
      vec2 room=(trim+vec2(extent.x,.0))/vec2(detail==1.?2.794:3.304,3.55);
      vec2 p=abs(fract(room)-.5);
      vec2 edge=1.-smoothstep(vec2(.274,.198)-.094*aa,vec2(.371,.294)+.094*aa,p);
      float street=clamp(trim.y*.251,.0,1.);
      float sill=1.-smoothstep(.021,.091+aa*.21,abs(p.y-.469));
      float glass=mix(.383,edge.x*edge.y,full);
      float sky=smoothstep(.11,1.,light);
      c=mix(c,vec3(.137,.201,.266)+vec3(.187,.201,.254)*sky,glass);
      c*=1.-sill*.212*full;
      c*=.637+.363*street;
      c*=.891+.167*cluster;
      float occupancy=hash(floor(room)+vec2(mod(seed,71.),mod(seed,113.)));
      float on=mix(.373,step(.598,occupancy),full);
      glow+=lamps*night*glass*on*(.151+.627*cluster);
      float signboard=1.-smoothstep(.19,1.6+aa*.371,abs(extent.y-trim.y-1.173));
      if(detail==2.)glow+=lamps*night*signboard*.476;
   }
   float direct=max(.0,light);
   float litSide=mix(.728,1.13,direct);
   if(information.z<.5)litSide=1.03;
   c*=mix(1.,litSide,day);
   c+=.039*gold*direct*vec3(1.,.581,.284)*day;
   finish(atmos(lit(c)+glow,vPos),1.);
}
`
export function horizon() {
  const g = new InstancedBufferGeometry()
  const points = [],
    indices = []
  // One roof and the two facades facing the observer. Their depth
  // agrees with the cylindrical terrain at every corner.
  for (let f = 0; f < 3; f++) {
    for (let [u, v] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1],
    ])
      points.push(u, v, f)
    const a = f * 4
    indices.push(a, a + 1, a + 2, a, a + 2, a + 3)
  }
  g.setIndex(indices)
  g.setAttribute('position', new Float32BufferAttribute(points, 3))
  g.instanceCount = 0
  const active = mesh(g, shader(high, low))
  active.userData.kind = 'valley districts'
  const local = [],
    current = [],
    previous = []
  const limit = 16384
  const slots = new InstancedInterleavedBuffer(new Float32Array(recordWidth * limit), recordWidth, 1)
  slots.setUsage(DynamicDrawUsage)
  for (const [i, key] of ['ridge', 'bearing', 'finishCode'].entries()) {
    g.setAttribute(key, new InterleavedBufferAttribute(slots, 4, i * 4))
  }
  active.userData.bays = (eye, fast, planes, sphere, streets) => {
    active.layers.mask = 0
    if (!fast || !U.motionTowns.value) return
    const count = selectTowns(local, eye, planes, sphere, streets, current, limit)
    if (!count) return
    let changed = current.length !== previous.length
    if (!changed)
      for (let i = 0; i < current.length; i++)
        if (previous[i] !== current[i]) {
          changed = true
          break
        }
    if (changed) {
      previous.length = 0
      let write = 0
      for (let i = 0; i < current.length; i += 2) {
        const source = current[i],
          use = current[i + 1] * recordWidth
        slots.array.set(use === source.length ? source : source.subarray(0, use), write)
        write += use
        previous.push(source, current[i + 1])
      }
      slots.clearUpdateRanges()
      slots.addUpdateRange(0, write)
      slots.needsUpdate = true
    }
    g.instanceCount = count
    active.layers.mask = 1
  }
  return function update(cells) {
    local.length = 0
    for (const group of cells.values())
      for (const ob of group) {
        const { geometry: g } = ob
        if (!g.userData.district) continue
        ob.userData.fastLimit = nearLimit
        const { center, radius } = districtVolume(g)
        local.push({ center, radius, ...g.userData.district })
      }
  }
}
