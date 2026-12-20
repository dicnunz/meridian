import { InstancedBufferGeometry, InstancedBufferAttribute, DynamicDrawUsage } from 'three'
import { mesh, shader, uni, U } from '../render.js'
import { airframe, disks } from './hull.js'
import { diode } from './lights.js'
import { flightPath } from './pitch.js'
const { max, min } = Math

const joint = `
flat varying vec3 bulb;
flat varying vec4 fibre;
varying vec3 offset;
varying vec2 sweep;
flat varying float phase;
`
const body =
  joint +
  diode +
  `
attribute vec4 tint,perch,thrust,part;
void main(){
   bulb=colourOf(part);
   fibre=tint;
   vec3 up=normalize(thrust.xyz);
   vec3 across=normalize(cross(up,vec3(sin(perch.w),0.,cos(perch.w))));
   vec3 forward=cross(across,up);
   offset=across*position.x+up*position.y+forward*position.z;
   float a=(perch.x-eye.x)/R;
   vPos=bend(perch.xyz)+vec3(offset.x*cos(a)-offset.y*sin(a),offset.y*cos(a)+offset.x*sin(a),offset.z);
   sweep=uv*2.-1.;
   phase=thrust.w*(mod(tint.a,2.)>.5?-1.:1.)+3.7*tint.a+perch.w;
   gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
   depth=1.+gl_Position.w;
   placeDepth();
}
`
const coat =
  joint +
  `
void main(){
  float metal=fibre.a==2.||fibre.a==4.?1.:.19;
  vec3 n=normalize(cross(dFdx(offset),dFdy(offset)));
  vec3 ray=normalize(vPos);
  vec3 source=-normalize(offset);
  float d=dot(offset,offset);
  float k=max(.0,dot(source,n));
  float spill=.0067/(.0034+d);
  float bounce=.073+.24*k;
  float edge=pow(1.-clamp(-dot(n,ray),0.,1.),3.);
  vec3 sky=vec3(.14,.212,.296)*(.621+.349*n.y)+vec3(.243,.161,.104)*(.554-.427*n.y);
  float view=pow(max(0.,dot(reflect(ray,n),source)),9.4);
  float specular=pow(max(0.,dot(reflect(ray,n),normalize(vec3(.312,.512,.674)))),17.);
  vec3 paint=fibre.rgb*(sky+bulb*spill*bounce);
  paint+=metal*(.105*edge+.52*specular)+bulb*spill*metal*.439*view;
  if(fibre.a==1.){
    vec3 q=normalize(offset);
    float rim=pow(clamp(-dot(q,ray),0.,1.),.423);
    float rings=1.-.023*sin(q.y*173.)*(1.-smoothstep(.046,.159,fwidth(q.y)));
    paint=bulb*(1.446+.569*rim)*rings+.136*rim*bulb*bulb;
  }
  if(fibre.a==3.)paint=mix(paint,bulb,.81);
  if(fibre.a==4.)paint+=fibre.rgb*.212;
  finish(paint,1.);
}
`
const fan =
  joint +
  `
void main(){
   float r=length(sweep);
   if(r>1.||r<.123)discard;
   // An integrated sweep on one disc, without an aliasing rotor.
   float line=.5+.5*cos(atan(sweep.x,sweep.y)*3.+phase*3.-.75*r);
   float tip=smoothstep(.918,.948,r);
   float alpha=(.106+.092*(1.-r)+.076*line*line*line+.168*tip)*(1.-smoothstep(.983,1.,r));
   vec3 shade=mix(vec3(.162,.178,.202)+.063*bulb,vec3(.686,.668,.621),tip);
   finish(shade,alpha);
}
`
function instance(geometry, material, kind, set) {
  const g = new InstancedBufferGeometry().copy(geometry)
  for (const [name, field] of Object.entries(set)) g.setAttribute(name, field)
  const ob = mesh(g, material, kind === 'propellers' ? 8.91 : 0.041)
  ob.userData.kind = 'flight-' + kind
  ob.userData.bays = () => {
    ob.layers.mask = 1
  }
  ob.visible = false
  return (count) => {
    g.instanceCount = count
    ob.visible = !!count
  }
}
function set(cap, high, paint, blades) {
  const stream = () => new InstancedBufferAttribute(new Float32Array(cap * 4), 4).setUsage(DynamicDrawUsage)
  const fields = { perch: stream(), thrust: stream(), part: stream() }
  const built = instance(airframe(high), paint, high ? 'inlay' : 'wings', fields)
  const rotor = instance(disks(), blades, 'propellers', fields)
  let count = 0
  return {
    add(pose, info, i, time) {
      if (count >= cap) return
      const { x, y, z, liftX, liftY, liftZ } = pose
      fields.perch.setXYZW(count, x, y, z, info[i + 3] * 6.2832)
      fields.thrust.setXYZW(count, liftX, liftY, liftZ, (time * (17.6 + 8 * info[i + 3])) % 6.283185)
      fields.part.setXYZW(count, info[i], info[i + 1], info[i + 2], info[i + 3])
      count++
    },
    finish() {
      if (count)
        for (const key in fields) {
          const field = fields[key]
          field.clearUpdateRanges()
          field.addUpdateRange(0, 4 * count)
          field.needsUpdate = true
        }
      built(count)
      rotor(count)
      count = 0
    },
  }
}
function hangar() {
  const paint = shader(body, coat)
  const blades = shader(body, fan, { transparent: true, depthWrite: false, forceSinglePass: true })
  return [set(48, true, paint, blades), set(420, false, paint, blades)]
}
// All of this fits inside the empty space below the jets, clear of roofs.
// A spectator on the ground never instantiates a single physical aircraft.
export function motors() {
  uni('inspectFleet', true)
  let near, far
  const plots = new WeakMap()
  return {
    project(eye, flight, venue, t, update) {
      const { x, y, z, scale } = venue
      if (
        !U.inspectFleet.value ||
        (eye.x - x) ** 2 + (eye.y - y) ** 2 + (eye.z - z) ** 2 > (156 * scale + 28) ** 2
      )
        return
      let fly = plots.get(flight)
      if (!fly) {
        fly = flightPath(flight, venue)
        plots.set(flight, fly)
      }
      update()
      const range = max(0.57, min(1.9, Math.max(innerHeight / 827, innerWidth / 1890)))
      const visible = fly.near(eye, 24 * range)
      if (!visible.length) return
      if (!near) [near, far] = hangar()
      fly.load(t)
      for (let i = 0; i < visible.length; i++) {
        const j = visible[i]
        const frame = fly.pose(j)
        const set = i < 48 && frame.d2 < (7.11 * range) ** 2 ? near : far
        set.add(frame, flight.keys, j * 4, t)
      }
    },
    done() {
      near?.finish()
      far?.finish()
    },
  }
}
