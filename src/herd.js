import * as T from 'three'
import { bovine } from './cattle.js'
import { poseBovine } from './gait.js'
import { jointObject } from './residents.js'
import { pastureOrigin, range, grazers, sampleGrazer, livestock } from './range.js'
import { X, Z, ground, shift } from './land.js'
import { U, uni, shader } from './render.js'
function material() {
  uni('hideInfo', new T.Vector2())
  return shader(
    `
    attribute vec4 tint;
    attribute float joint;
    attribute vec2 secondary;
    uniform mat4 joints[15];
    uniform vec2 hideInfo;
    varying vec4 paint;
    varying vec3 outside,point;
    void main(){
      mat4 part=joints[int(joint+.01)];
      mat4 alternate=joints[int(secondary.x+.01)];
      mat4 bind=part*(1.-secondary.y)+alternate*secondary.y;
      outside=mat3(modelMatrix)*mat3(bind)*normal;
      paint=tint;
      point=position;
      vec3 local=position;
      if(tint.w==5.){
        float close=smoothstep(.972,.999,cos(clock*1.46+hideInfo.x*86.));
        local.y=mix(local.y,1.448,close*.98);
      }
      if(tint.w==3.&&local.y<1.082)local.y+=.009*cos(clock*9.81+hideInfo.x*75.);
      vec3 q=(bind*vec4(local,1.)).xyz;
      vec3 rel=modelMatrix[3].xyz-eye+mat3(modelMatrix)*q;
      float a=rel.x/R,halfSin=sin(a*.5),r=R-rel.y-eye.y;
      vPos=vec3(r*sin(a),rel.y+2.*r*halfSin*halfSin,rel.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(vPos,1.);
      if(casting){gl_Position=shadowClip(vPos);depth=1.;return;}
      depth=gl_Position.w+1.;
      placeDepth();
    }`,
    `
    uniform vec2 hideInfo;
    varying vec4 paint;
    varying vec3 outside,point;
    float marbling(vec2 u){
      return noise(u)*.632+noise(u*2.36+1.4)*.219+noise(u*5.75)*.103+noise(u*15.377)*.046;
    }
    void main(){
      vec3 n=normalize(outside);
      vec3 view=normalize(-vPos);
      if(dot(n,view)<0.)n=-n;
      float range=length(vPos);
      float near=1.-smoothstep(3.61,14.,range);
      float m=floor(paint.w+.5);
      vec3 c=paint.rgb;
      float glint=.056;
      float id=hideInfo.y;
      if(m==1.||m==2.||m==6.){
        vec2 uv=point.zy+point.x*vec2(.434,.894);
        vec2 sk=uv*vec2(2.43,2.889)+hideInfo.x*41.;
        float large=marbling(sk);
        float strands=(noise(uv*vec2(576.,387.))-.486)*near;
        float border=.503+(point.y-.761)*.08;
        float feather=.015+min(.093,.16*fwidth(large));
        float white=smoothstep(border-feather,border+feather,large+strands*.052);
        // Several herds share the survey's breeding stock. Individual coat
        // markings are continuous across shoulders, stomach and lower legs.
        vec3 dark=vec3(.105,.093,.089);
        if(id==1.||id==3.)dark=vec3(.467,.211,.106);
        if(id==5.)dark=vec3(.326,.131,.07);
        if(id==3.||id==4.||id==5.)white*=.13;
        if(m==6.)white*=.09;
        if(m==2.){
          float line=abs(point.x)+.047*(large-.44)+strands*.008;
          float cap=1.-smoothstep(.011,.033,line+.076*(1.351-point.y));
          white=(id==1.||id==3.||id==5.)?1.-smoothstep(1.562,1.66,point.y):max(.12*white,cap);
        }
        if(m==1.&&point.y<.546){
          float sock=1.-smoothstep(.263,.337,point.y+.243*(large-.5));
          white=mix(white,1.,sock);
        }
        c=mix(dark,vec3(.944,.904,.808),white);
        c*=.886+.204*large+.228*strands;
        c*=.71+.29*smoothstep(.13,.656,point.y);
        glint=.073;
      }else if(m==5.){
        c+=.109*air(reflect(-view,n));
        glint=.57;
      }else if(m==3.){
        c*=.853+.277*noise(point.xy*244.);
        glint=.275;
      }
      float key=max(0.,dot(sun,n));
      float sky=.612+.177*n.y+.476*key;
      float edge=pow(1.-max(0.,dot(n,view)),3.);
      vec3 H=normalize(view+sun);
      float shine=glint*pow(max(0.,dot(H,n)),m==5.?127.:39.);
      vec3 result=c*sky+vec3(1.,.88,.72)*(shine+.054*edge);
      finish(atmos(lit(result)*direct(vPos)+passingLights(vPos)*.23,vPos),1.);
    }`,
    { mask: 'void main(){gl_FragColor=vec4(1.);}' },
  )
}
export function stock() {
  uni('enclosure', new T.Vector2(1e6, 1e6))
  uni(
    'beasts',
    Array.from({ length: 4 }, () => new T.Vector4(1e6, 1e6, 0, 0)),
  )
  const mat = material()
  const geometries = [0, 1, 2].map(bovine)
  const herd = grazers.map(() => {
    const o = jointObject(geometries[0], mat, 'cattle')
    const rig = o.onBeforeRender
    const paint = new T.Vector2()
    o.onBeforeRender = (...args) => {
      rig(...args)
      U.hideInfo.value = paint
    }
    o.visible = false
    return { o, paint }
  })
  return (p, t, fast) => {
    livestock.length = 0
    p.stock = null
    U.enclosure.value.set(1e6, 1e6)
    for (let { o } of herd) o.visible = false
    const i = Math.round((p.x - shift(p.z)) / X),
      j = Math.round((p.z + 180) / Z)
    const far = fast ? 81 : 246
    const dz = p.z - Z * j + 180
    if (Math.abs(dz) > far + 54 || p.y > far + 263 || Math.abs(i * X - p.x) > far + 462 || !range(i, j))
      return
    U.enclosure.value.set(pastureOrigin(i,j), j * Z - 180)
    for (const v of U.beasts.value) v.set(1e6, 1e6, 0, 0)
    let nearest = 71,
      shadow = 0
    for (let k = 0; k < herd.length; k++) {
      const a = sampleGrazer(i, j, k, t)
      const { o, paint } = herd[k]
      a.y = ground(a.x, a.z)
      const distance = Math.hypot(a.x - p.x, a.y - p.y, a.z - p.z)
      if (distance > far) continue
      if (distance < nearest) {
        nearest = distance
        p.stock = { x: a.x - p.x, z: a.z - p.z, distance, seed: a.seed }
      }
      if (distance < 14) livestock.push(a)
      if (distance < 19 && shadow < 4)
        U.beasts.value[shadow++].set(a.x, a.z, Math.sin(a.yaw) / a.size, Math.cos(a.yaw) / a.size)
      const level = fast ? (distance < 10 ? 1 : 0) : distance < 13 ? 2 : distance < 48 ? 1 : 0
      o.visible = true
      o.geometry = geometries[level]
      o.position.set(a.x, a.y, a.z)
      o.rotation.y = a.yaw
      o.scale.setScalar(a.size)
      paint.set(a.seed, a.coat)
      poseBovine(o.userData.joints, p, a, t)
    }
  }
}
