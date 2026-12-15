// The third level of detail keeps the same journeys, kerb occupancy,
// paint, roof height and brake lights. Two instanced draws replace
// hundreds of individual car bodies and light sources at altitude.
import {
  BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  DynamicDrawUsage,
  AdditiveBlending,
} from 'three'
import { mesh, shader, U } from '../render.js'
import { bell } from '../bell/survey.js'
import { autoColours } from '../vehicles.js'
import { lux } from './gleam.js'

const road = `
attribute vec4 carPosition; // x, altitude, z, forward X
attribute vec4 carSignal;   // forward Z, roof, brake (-1 for parked), rear of cabin
attribute vec3 carPaint;
vec3 seat(vec3 p) {
  vec2 f=vec2(carPosition.w,carSignal.x);
  return carPosition.xyz+vec3(f.y*p.x+f.x*p.z,p.y,f.y*p.z-f.x*p.x);
}
`
const drive =
  road +
  `
varying vec3 gridPoint,coat;
varying float glass;
void main(){
  vec3 q=position;
  glass=step(.942,position.y)*(1.-step(1.86,abs(position.z)));
  q.y=position.y<.5?.063:position.y<1.4?.996:carSignal.y;
  q.z-=step(.942,position.y)*max(.0,carSignal.w)*step(-1.65,q.z)*(1.-step(.0,q.z));
  gridPoint=seat(q);
  coat=carPaint;
  vPos=bend(modelMatrix[3].xyz+gridPoint);
  gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
  depth=1.+gl_Position.w;
  placeDepth();
}
`
const body =
  lux +
  `
varying vec3 gridPoint,coat;
varying float glass;
void main(){
  float d=length(vPos);
  vec3 ray=vPos/max(.001,d);
  vec3 N=normalize(cross(dFdx(vPos),dFdy(vPos)));
  if(dot(N,ray)>.0)N=-N;
  float shine=max(.0,dot(N,sun));
  float ref=max(.0,dot(reflect(ray,N),sun));
  vec3 base=coat*(.737+.188*N.y)+vec3(.021,.029,.035);
  float pane=step(.995,glass)*(1.-smoothstep(.911,.989,N.y));
  base=mix(base,vec3(.111,.168,.216)+.045*max(.0,N.y),pane);
  float shade=skylineShade(gridPoint,N,d);
  vec3 c=lit(base*(.626+.527*shine))*shade;
  c+=vec3(1.,.914,.737)*pow(ref,46.)*shade*day*(.182+.422*pane);
  if(day<.87)c+=lampColour(districtLight(gridPoint.xz),base,.834);
  finish(atmos(c,vPos),1.);
}
`
// Two blurred bright points survive in the distance. The longer,
// downward cone belongs to the headlamps and lies on the street.
const flare =
  road +
  `
varying vec2 rad;
varying vec3 energy;
void main(){
 vec2 f=vec2(carPosition.w,carSignal.x);
 vec3 o=modelMatrix[3].xyz;
 bool pool=position.z>1.5;
 float side=sign(position.z);
 vec3 a=bend(o+seat(vec3(.0,.737,side*2.207)));
 float d=max(1.,length(a));
 float facing=side*dot(f,-a.xz/d);
 float brake=max(.0,carSignal.z);
 float spread=smoothstep(232.,1730.,d);
 float strength=(1.-smoothstep(1748.,3630.,d))*(1.-.58*spread)*(1.-smoothstep(.08,.88,day));
 rad=position.xy;
 if(pool){
    vec2 g=position.xy;
    vec3 pos=vec3(g.x*(3.+1.51*g.y),.161,6.99+g.y*5.31);
    vPos=bend(o+seat(pos));
    energy=vec3(.183,.179,.144)*strength;
 }else{
    float width=.918+.0046*d;
    vPos=a*(1.-.43/d)+vec3(position.xy*width,0.)*mat3(viewMatrix);
    float light=.172+.828*smoothstep(-.2,.68,facing);
    vec3 tint=side>.0?vec3(1.44,1.287,1.017):vec3(1.32,.166,.037)*(.582+.691*brake);
    energy=light*tint*strength;
 }
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 depth=1.+gl_Position.w;
 placeDepth();
}
`
const pinpoints = `
varying vec2 rad;
varying vec3 energy;
void main(){
 float q=dot(rad,rad);
 float falloff=(.867*exp(-q*24.)+.115*exp(-q*4.8))*(1.-smoothstep(.517,.973,q));
 finish(energy,falloff);
}
`
function geometry(verts, tri, attrs) {
  const g = new InstancedBufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(verts), 3))
  g.setIndex(tri)
  for (let [name, attr] of Object.entries(attrs)) g.setAttribute(name, attr)
  return g
}
function chassis(attrs) {
  const verts = [],
    tri = []
  const ring = (w, h, a, b) => verts.push(-w, h, a, w, h, a, w, h, b, -w, h, b)
  ring(0.973, 0, -2.23, 2.231)
  ring(0.942, 0.95, -2.22, 2.187)
  // The break in the belt leaves both the bonnet and the rear deck
  // horizontal. These faces catch the skylight from above.
  ring(0.942, 0.95, -1.507, 1.218)
  ring(0.721, 2, -0.923, 0.431)
  for (let k of [0, 4, 8])
    for (let i = 0; i < 4; i++) {
      const a = k + i,
        b = k + ((i + 1) % 4)
      if (k === 4 && (i === 1 || i === 3)) continue
      tri.push(a, b, b + 4, a, b + 4, a + 4)
    }
  tri.push(12, 13, 14, 14, 15, 12)
  return geometry(verts, tri, attrs)
}
function lamps(attrs) {
  const verts = [],
    tri = []
  for (let v of [-1, 1, 2]) {
    const i = verts.length / 3
    verts.push(-1, -1, v, 1, -1, v, 1, 1, v, -1, 1, v)
    tri.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  return geometry(verts, tri, attrs)
}
const heights = [1.573, 1.776, 1.703, 1.496, 1.798, 1.412, 1.641, 1.478]
const rear = [0.026, 0, 0.473, 0.351, 0.466, 0.137, 0.18, 0.124]
export function distanceCars(n) {
  const attr = (k) => new InstancedBufferAttribute(new Float32Array(n * k), k).setUsage(DynamicDrawUsage)
  const carPosition = attr(4),
    carPaint = attr(3),
    carSignal = attr(4)
  const link = { carPosition, carSignal }
  const geometry = chassis({ ...link, carPaint })
  const bulbs = lamps(link)
  const coat = mesh(geometry, shader(drive, body), 0.72)
  const glow = shader(flare, pinpoints, {
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  })
  glow.forceSinglePass = glow.economy.forceSinglePass = true
  const light = mesh(bulbs, glow, 7.932)
  for (let ob of [coat, light]) {
    ob.position.set(bell.x, 0, bell.z)
    ob.userData.kind = ob === coat ? 'distant-fleet' : 'distant-lamps'
    ob.userData.bays = () => (ob.layers.mask = ob.visible ? 1 : 0)
  }
  let count = 0,
    onRoad = 0
  function add(x, y, z, fx, fz, id, braking) {
    const col = autoColours[id & 15]
    const style = (id >> 4) & 7
    carPosition.setXYZW(count, x, y, z, fx)
    carPaint.setXYZ(count, (col >> 16) / 255, ((col >> 8) & 255) / 255, (col & 255) / 255)
    carSignal.setXYZW(count, fz, heights[style], braking, rear[style])
    count++
    if (braking >= 0) onRoad = count
  }
  function finish() {
    geometry.instanceCount = count
    bulbs.instanceCount = onRoad
    coat.visible = count > 0
    light.visible = onRoad > 0 && U.day.value < 0.88
    if (count)
      for (let a of [carPosition, carSignal, carPaint]) {
        a.clearUpdateRanges()
        a.addUpdateRange(0, a.itemSize * count)
        a.needsUpdate = true
      }
    count = 0
    onRoad = 0
  }
  return { add, finish }
}
