import * as T from 'three'
import { camera, mesh, shader } from './render.js'
import { flock } from './flock.js'
import { birdGeometry } from './plumage.js'

function feathers() {
  return shader(
    `
   attribute vec4 tint,anchor,pose,timing;
   varying vec3 light;
   mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
   void main(){
     vec3 q=position,n=normal;
     float flight=pose.w;
     float beat=timing.x;
     float power=timing.y;
     float reach=abs(q.x),dir=sign(q.x);
     float peck=timing.w;
     if(tint.w==1.){
       // Humerus, wrist and outer feathers are offset in phase. The wrist
       // folds on the upstroke and straightens on the power stroke.
       float a=.148+power*.689*sin(beat);
       float b=power*(.317*sin(beat-1.174)-.268*cos(beat));
       float c=-.18+power*.334*sin(beat-1.863);
       float arm=clamp(reach-.048,.0,.256);
       float fore=clamp(reach-.304,.0,.201);
       float tip=max(.0,reach-.505);
       float width=arm*cos(a)+fore*cos(a+b)+tip*cos(a+b+c);
       float rise=arm*sin(a)+fore*sin(a+b)+tip*sin(a+b+c);
       vec3 closed=vec3(dir*(.068+.027*cos(reach*4.)-.022*max(.0,reach-.381)),
         q.z*.211+.092*reach-.006,.079-reach*.548);
       vec3 open=vec3(dir*(.048+width),q.y+rise,q.z+power*.057*sin(beat+.913)*reach);
       q=mix(closed,open,flight);
       n.xy=turn(dir*mix(-1.394,a+step(.305,reach)*b+step(.506,reach)*c,flight))*n.xy;
     }else if(tint.w==2.){
       mat2 look=turn(-timing.z);
       q.xz=look*(q.xz-vec2(0.,.173))+vec2(0.,.173);
       n.xz=look*n.xz;
       q.yz=turn(peck*.65)*(q.yz-vec2(.024,.097))+vec2(.024,.097);
     }else if(tint.w==3.){
       q.yz=turn(1.38*flight)*(q.yz-vec2(-.051,-.043))+vec2(-.051,-.043);
     }
     if(tint.w!=3.){
       q.yz=turn(.471*peck)*q.yz;
       n.yz=turn(.471*peck)*n.yz;
     }
     mat2 pitch=turn(-pose.y),roll=turn(pose.z),heading=turn(-pose.x);
     q.yz=pitch*q.yz;n.yz=pitch*n.yz;
     q.xy=roll*q.xy;n.xy=roll*n.xy;
     q.xz=heading*q.xz;n.xz=heading*n.xz;
     vec3 rel=anchor.xyz-eye+q*anchor.w;
     float angle=rel.x/R,r=R-eye.y-rel.y,h=sin(angle*.5);
     vPos=vec3(r*sin(angle),rel.y+2.*r*h*h,rel.z);
     gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
     if(casting){gl_Position=vec4(shadowLoc(vPos),1.);depth=1.;return;}
     depth=gl_Position.w+1.;
     placeDepth();
     if(dot(n,vPos)>.0)n=-n;
     float diffuse=.693+.164*n.y+.341*max(-.173,dot(n,sun));
     light=tint.rgb*diffuse;
   }`,
    `
     varying vec3 light;
     void main(){
       finish(atmos(lit(light)*direct(vPos)+streetBounce(light),vPos),1.);
     }
   `,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}
const names = ['anchor', 'pose', 'timing']
function batch(type, near, material) {
  const model = birdGeometry(type, near)
  const g = new T.InstancedBufferGeometry()
  for (const k of ['normal', 'position', 'tint']) g.setAttribute(k, model.attributes[k])
  g.setIndex(model.index)
  for (let name of names) {
    const a = new T.InstancedBufferAttribute(new Float32Array(4 * 96), 4)
    g.setAttribute(name, a.setUsage(T.DynamicDrawUsage))
  }
  g.instanceCount = 0
  const ob = mesh(g, material, 1)
  Object.assign(ob.userData, { kind: 'bird', always: true })
  if (near) ob.layers.enable(1)
  if (near) {
    // Small, soft contact below the feet stays when adaptive graphics
    // switch off the much larger solar shadow map.
    const pad = new T.InstancedBufferGeometry()
    pad.setAttribute('position', new T.Float32BufferAttribute([-1, 0, -1, 1, 0, -1, 1, 0, 1, -1, 0, 1], 3))
    pad.setIndex([0, 1, 2, 0, 2, 3])
    pad.setAttribute('anchor', g.attributes.anchor)
    pad.setAttribute('pose', g.attributes.pose)
    const m = shader(
      `
      attribute vec4 anchor,pose;
      varying vec2 q;
      void main(){
        q=position.xz;
        if(pose.w>.045||length(anchor.xyz-eye)>26.){
          gl_Position=vec4(2.,2.,2.,1.);depth=1.;vPos=vec3(0.);
          return;
        }
        float c=cos(pose.x),s=sin(pose.x);
        vec2 d=mat2(c,-s,s,c)*(q*vec2(.224,.347));
        project(anchor.xyz+vec3(d.x*anchor.w,-.211*anchor.w+.009,d.y*anchor.w));
      }`,
      `
      varying vec2 q;
      void main(){
        vec2 u=abs(q)-vec2(.171,.113);
        float feet=exp(-41.*dot(u,u));
        float shadow=.372*exp(-3.19*dot(q,q))+.351*feet;
        finish(vec3(.058,.041,.025),shadow);
      }`,
      { transparent: true, depthWrite: false },
    )
    const contact = mesh(pad, m, 1)
    contact.userData.always = true
    ob.userData.contact = contact
  }
  return ob
}
export function birds() {
  const mat = feathers(),
    flights = flock()
  const groups = []
  return (p, t, fast) => {
    for (let ob of groups) if (ob) ob.geometry.instanceCount = 0
    const focus = Math.min(3.6, 64 / camera.fov)
    flights(
      p,
      t,
      fast,
      (type, x, y, z, yaw, pitch, bank, size, flight, phase, strength, look, peck = 0) => {
        const d = Math.hypot(x - p.x, y - p.y, z - p.z)
        if (d > (fast ? 415 : 620) || (flight < 0.54 && d > focus * 84)) return
        const close = d < Math.min(122, focus * Math.max(0.86, size) * (fast ? 14 : 46))
        if (!close && flight < 0.44 && d > 44 * focus) return
        const index = type * 2 + Number(close)
        const ob = (groups[index] ??= batch(type, close, mat))
        const g = ob.geometry,
          k = g.instanceCount
        if (k >= 96) return
        const v = g.attributes
        v.anchor.setXYZW(k, x, y, z, size)
        v.pose.setXYZW(k, yaw, pitch, bank, flight)
        v.timing.setXYZW(k, phase, strength, look, peck)
        g.instanceCount++
      },
    )
    for (let ob of groups)
      if (ob) {
        ob.visible = ob.geometry.instanceCount > 0
        const contact = ob.userData.contact
        if (contact) {
          contact.visible = ob.visible
          contact.geometry.instanceCount = ob.geometry.instanceCount
        }
        if (!ob.visible) continue
        for (let n of names) {
          const a = ob.geometry.attributes[n]
          a.clearUpdateRanges()
          a.addUpdateRange(0, 4 * ob.geometry.instanceCount)
          a.needsUpdate = true
        }
      }
  }
}
