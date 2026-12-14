import * as T from 'three'
import { Batch } from './batch.js'
import { colonnade, fittings, visitBays, slots } from './serviceBays.js'
import { mesh, shader } from './render.js'

function makeSet(close, material) {
  const points = new Batch()
  if (close) fittings(points)
  else colonnade(points)
  const g = points.build(),
    inst = new T.InstancedBufferGeometry()
  for (let [key, value] of Object.entries(g.attributes)) inst.setAttribute(key, value)
  inst.setIndex(g.index)
  const attr = new T.InstancedBufferAttribute(new Float32Array(slots[Number(close)] * 4), 4).setUsage(
    T.DynamicDrawUsage,
  )
  inst.setAttribute('bay', attr)
  inst.instanceCount = 0
  const model = mesh(inst, material, -3)
  Object.assign(model.userData, { kind: 'service deck', always: true })
  model.visible = false
  model.userData.bays = (eye, fast, frustum, sphere) => {
    let count = 0
    const place = (x, y, sign, w, dx, dy, dz, range) => {
      sphere.center.set(dx, dy, dz)
      sphere.radius = 51
      // Retain off-camera casters close enough to affect the shot.
      if ((fast || range > 141) && !frustum.intersectsSphere(sphere)) return
      if (count < attr.count) attr.setXYZW(count++, x, y, sign, w)
    }
    visitBays(eye, fast, close, place)
    model.visible = count > 0
    model.layers.mask = !fast && Math.abs(eye.z) > 49861 ? 3 : 1
    inst.instanceCount = count
    if (count) {
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, count * 4)
      attr.needsUpdate = true
    }
  }
}
export function seaWalls() {
  const material = shader(
    `
    attribute vec4 tint,bay;
    varying vec4 enamel;
    varying vec3 wall;
    void main(){
      vec3 place=vec3(position.x+bay.x,position.y+bay.y,bay.z*(49999.25-position.z*bay.w));
      enamel=tint;
      wall=place;
      project(place);
    }
  `,
    `
    varying vec4 enamel;
    varying vec3 wall;
    void main(){
      vec3 n=normalize(cross(dFdx(vPos),dFdy(vPos)));
      vec3 ray=normalize(vPos);
      if(dot(n,ray)>.0)n=-n;
      float cosine=dot(n,sun);
      float diffuse=.682+.501*max(.0,cosine)+.077*n.y;
      vec3 paint=enamel.rgb;
      float d=length(vPos);
      if(d<300.){
        vec3 point=wall;
        float streak=noise(vec2(point.x*.21+point.z*.011,point.y*.621));
        float grain=noise(point.xy*4.732+point.z*2.93);
        paint*=1.+.156*(streak-.56)+.082*(grain-.424);
      }
      float spec=pow(max(.0,dot(reflect(ray,n),sun)),26.);
      paint+=vec3(.264,.311,.327)*spec;
      float fade=smoothstep(.031,1.316,49999.25-abs(wall.z));
      float edge=pow(1.-abs(dot(ray,n)),3.);
      vec3 c=lit(paint*diffuse*(.47+.53*fade)+.071*edge);
      c*=direct(vPos);
      c+=enamel.w*paint*(.827+.103*day);
      c+=vec3(.034,.047,.073)*(1.-day)*max(.0,n.y);
      vec3 fog=air(ray);
      float mist=1.-(1.-storm*.922*smoothstep(6.,1773.,d))*exp(-d*mix(.000033,.0000505,day));
      finish(mix(c,fog,mist),1.);
    }
  `,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
  makeSet(false, material)
  makeSet(true, material)
}
