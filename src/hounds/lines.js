import * as T from 'three'
import { shader, mesh, U, uni } from '../render.js'
// The loop, line and snap have their own radii. Their centres share a
// tangential frame, so no rings come apart as the lead goes slack.
function webbing() {
  const positions = [],
    faces = []
  const n = 8
  let serial = 0
  function strip(list, k) {
    for (let j = 0; j < list.length; j++) {
      const [s, r] = list[j]
      for (let i = 0; i < n; i++) {
        positions.push(s + k, r, (2 * Math.PI * i) / n)
        const v = serial + i,
          w = serial + ((i + 1) % n)
        if (j) faces.push(v - n, w - n, v, w - n, w, v)
      }
      serial += n
    }
  }
  strip(
    Array.from({ length: 21 }, (_, i) => [i / 20, 0.0078]),
    0,
  )
  strip(
    [
      [0, 0.0079],
      [0.15, 0.014],
      [0.26, 0.011],
      [0.68, 0.011],
      [0.74, 0.014],
      [0.89, 0.014],
      [1, 0.009],
    ],
    2,
  )
  strip(
    Array.from({ length: 17 }, (_, i) => [i / 16, 0.0084]),
    4,
  )
  strip(
    [
      [0, 0.004],
      [0.16, 0.0124],
      [0.26, 0.0096],
      [0.94, 0.0096],
      [1, 0.0061],
    ],
    6,
  )
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  g.setIndex(faces)
  return g
}
const line = `
uniform vec4 dogLead,leadPalm;
varying vec3 mark,fn;
void main(){
 float part=floor(position.x*.5);
 float s=position.x-2.*part,r=position.y,a=position.z;
 vec3 span=leadPalm.xyz;
 float slack=1.-smoothstep(.62,1.459,length(span));
 vec3 sag=vec3(dogLead.x*(.085+.289*slack),-min(.21+.417*slack,.719*span.y),dogLead.y*(.085+.289*slack));
 vec3 p=s*span+sag*s*(1.-s);
 vec3 tangent=normalize(span+sag*(1.-s*2.));
 vec3 across=vec3(leadPalm.w,0.,dogLead.w);
 if(part==1.) {
    tangent=normalize(span+sag);
    p=(.0027+s*.049)*tangent;
 }else if(part==2.){
    float e=s*6.2831853;
    vec3 A=normalize(span-sag);
    vec3 B=normalize(cross(A,across));
    p=span+.081*(A*(1.-cos(e))+.44*B*sin(e))-.048*A;
    tangent=normalize(A*sin(e)+B*.44*cos(e));
 }else if(part==3.) {
    tangent=normalize(span-sag);
    p=span+(-.064+s*.046)*tangent;
 }
 vec3 x=normalize(cross(across,tangent));
 vec3 y=normalize(cross(tangent,x));
 fn=x*sin(a)+y*cos(a);
 p+=fn*r;
 mark=vec3(s,a,part);
 vec3 rel=modelMatrix[3].xyz-eye+p;
 float k=rel.x/R,t=sin(.5*k),h=R-eye.y-rel.y;
 vPos=vec3(h*sin(k),rel.y+2.*h*t*t,rel.z);
 gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
 if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
 depth=gl_Position.w+1.;
 placeDepth();
}`
const flax = `
uniform vec4 dogLead;
varying vec3 mark,fn;
void main(){
  float s=mark.x;
  vec3 n=normalize(fn),view=normalize(-vPos);
  float edge=dot(view,n);
  float diffuse=clamp(dot(sun,n),.0,1.);
  bool metal=abs(mark.z-1.)<.49||mark.z>2.5;
  float st=abs(fract(s*57.)-.5);
  vec3 base=dogLead.z<.34?vec3(.731,.211,.089):dogLead.z<.66?vec3(.037,.37,.334):vec3(.076,.219,.487);
  float seam=(1.-smoothstep(.013,.23,abs(edge-.431)))*smoothstep(.072,.309,st);
  vec3 c=metal?vec3(.853,.681,.417):mix(base,vec3(.99,.716,.421),seam*.923);
  c=lit(c*(.672+.182*n.y+.517*diffuse))*direct(vPos);
  if(metal){
     c+=air(reflect(-view,n))*.219;
     c+=vec3(.773,.632,.417)*pow(max(.0,dot(n,normalize(sun+view))),52.)*day;
  }
  finish(atmos(c,vPos),1.);
}`
export function leads() {
  const g = webbing()
  uni('dogLead', new T.Vector4())
  uni('leadPalm', new T.Vector4())
  const mat = shader(line, flax, { mask: 'void main(){gl_FragColor=vec4(1.);}' })
  const pool = [],
    clip = new T.Vector3(),
    p = new T.Vector3()
  function make() {
    const obj = mesh(g, mat, 1)
    obj.userData.kind = 'lead'
    obj.userData.rigidRadius = 2.849
    const palm = (obj.userData.palm = new T.Vector4())
    const tag = (obj.userData.tag = new T.Vector4())
    obj.onBeforeRender = (r, s, c, g, m) => {
      U.dogLead.value = tag
      U.leadPalm.value = palm
      m.uniformsNeedUpdate = true
    }
    return obj
  }
  let n = 0
  function draw(d, body, t) {
    const obj = (pool[n] ??= make())
    n++
    obj.visible = true
    const s = Math.sin(body.rotation.y),
      c = Math.cos(body.rotation.y)
    // Match the ring's central eye and the shoulder blend of
    // the webbing even when the dog is tracking a scent.
    const m = body.userData.joints
    clip.set(0, 0.61654, 0.167)
    p.copy(clip).applyMatrix4(m[2]).lerp(clip.applyMatrix4(m[0]), 0.2722)
    p.multiplyScalar(d.size).applyQuaternion(body.quaternion).add(body.position)
    obj.position.copy(p)
    const w = Math.sin(t * 4.53 + d.actor)
    obj.userData.tag.set(c * w, -s * w, (d.seed + 0.18) % 1, -s)
    obj.userData.palm.set(d.grip.x - p.x, d.grip.y - p.y, d.grip.z - p.z, c)
  }
  function finish() {
    for (let i = n; i < pool.length; i++) pool[i].visible = false
    n = 0
  }
  return { draw, finish }
}
